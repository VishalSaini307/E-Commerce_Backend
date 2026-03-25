import { Router } from 'express';

import {createOrder,getAllOrders,getMyOrders,getOrderById,updateOrderStatus,} from '../controllers/orderController';
import { authorize, protect } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import {createOrderSchema,getAllOrdersSchema,orderIdSchema,updateOrderStatusSchema,} from '../validators/orderValidators';

const router = Router();

router.use(protect);

router.get('/my-orders', getMyOrders);
router.post('/', validateRequest(createOrderSchema), createOrder);
router.get('/',authorize('admin'),validateRequest(getAllOrdersSchema),getAllOrders);
router.get('/:id', validateRequest(orderIdSchema), getOrderById);
router.patch('/:id/status',authorize('admin'),validateRequest(updateOrderStatusSchema),updateOrderStatus);

export default router;
