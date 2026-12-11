import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';

export function createBookingRoutes(
  controller: BookingController,
  requireAuth: RequestHandler
): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/me', controller.getMyBookings);
  router.post('/:id/cancel', controller.cancelBooking);

  return router;
}
