import { NextFunction, Request, Response } from 'express';
import { BadRequestError } from '../errors/AppError';
import { EventService } from '../services/EventService';

/**
 * HTTP controller for event creation, listing, searching, updating, and deletion.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true';
      const events = this.eventService.getUpcomingEvents(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.searchEvents(req.query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseIdParam(req.params.id);
      const event = this.eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseIdParam(req.params.id);
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };

  private parseIdParam(rawId: string | string[]): number {
    const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
    const id = Number(idStr);
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestError('Invalid event ID');
    }
    return id;
  }
}
