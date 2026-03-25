import { Router } from 'express';

import {addOrUpdateReview,createProduct,deleteProduct,getProductById,getProducts,updateProduct} from '../controllers/productController';
import { authorize, protect } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import {createProductSchema,getProductByIdSchema,getProductsSchema,reviewSchema,updateProductSchema,} from '../validators/productValidators';

const router = Router();

router.get('/', validateRequest(getProductsSchema), getProducts);
router.get('/:id', validateRequest(getProductByIdSchema), getProductById);
router.post('/',protect,authorize('admin'),validateRequest(createProductSchema),createProduct);
router.put('/:id',protect,authorize('admin'),validateRequest(updateProductSchema),updateProduct);
router.delete('/:id',protect,authorize('admin'),validateRequest(getProductByIdSchema),deleteProduct);
router.post('/:id/reviews',protect,validateRequest(reviewSchema),addOrUpdateReview);

export default router;
