import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { EventController } from '../controllers/EventController';
import { requireAdmin } from '../middleware/authMiddleware';

export function createEventRoutes(
  controller: EventController,
  bookingController: BookingController,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.use(requireAuth);

  router.get('/', controller.list);
  router.get('/search', controller.search);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);

  router.post('/:id/book', bookingController.bookTickets);
  router.post('/:id/add-seats', requireAdmin, bookingController.addSeats);

  return router;
}
