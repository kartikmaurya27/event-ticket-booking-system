import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../errors/AppError';
import {
  AuthTokenPayload,
  IUserRepository,
  PublicUser,
  User,
  UserRole,
} from '../types/models';

export interface RegisterInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
  adminInviteCode?: unknown;
}

export interface LoginInput {
  email?: unknown;
  password?: unknown;
}

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Handles user registration, credential verification, and JWT issuance.
 */
export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtSecret: string,
    private readonly adminInviteCode?: string
  ) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new BadRequestError('Name is required');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new BadRequestError('A valid email address is required');
    }
    if (password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters long');
    }

    const role = this.resolveRole(input.role, input.adminInviteCode);

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = this.userRepository.create({ name, email, passwordHash, role });

    return {
      user: this.toPublicUser(created),
      token: this.signToken(created),
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new BadRequestError('Email and password are required');
    }

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      user: this.toPublicUser(user),
      token: this.signToken(user),
    };
  }

  verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as AuthTokenPayload;
      if (!decoded || typeof decoded.userId !== 'number' || !decoded.role) {
        throw new UnauthorizedError('Invalid authentication token');
      }
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  private resolveRole(requestedRole: unknown, inviteCode: unknown): UserRole {
    if (requestedRole === undefined || requestedRole === null || requestedRole === 'user') {
      return 'user';
    }
    if (requestedRole === 'admin') {
      if (
        this.adminInviteCode &&
        typeof inviteCode === 'string' &&
        inviteCode === this.adminInviteCode
      ) {
        return 'admin';
      }
      throw new ForbiddenError('Valid admin invite code is required to register as admin');
    }
    throw new BadRequestError('Invalid role specified');
  }

  private signToken(user: User): string {
    const payload: AuthTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });
  }

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
