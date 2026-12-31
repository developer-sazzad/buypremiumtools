import { Router } from 'express';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { requireAdmin, requirePermission } from '../middleware/authorize.js';
import { authLimiter, sensitiveLimiter } from '../middleware/rateLimiter.js';
import { uploadDigitalAsset, uploadPublicImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  blogPostSchema,
  cartAddSchema,
  categorySchema,
  checkoutSchema,
  couponSchema,
  productSchema,
  profileUpdateSchema,
  reviewSchema,
  ticketSchema,
} from '../validators/schemas.js';

import * as authCtrl from '../controllers/authController.js';
import * as prodCtrl from '../controllers/productController.js';
import * as cartCtrl from '../controllers/cartWishlistController.js';
import * as orderCtrl from '../controllers/orderPaymentController.js';
import * as fulfillCtrl from '../controllers/fulfillmentController.js';
import * as engageCtrl from '../controllers/engagementController.js';
import * as adminCtrl from '../controllers/cmsAdminController.js';
import * as chatCtrl from '../controllers/liveChatController.js';

const router = Router();

// ==================== /api/auth & /api/users ====================
router.post('/auth/register', authLimiter, authCtrl.registerWithJwt);
router.post('/auth/login', authLimiter, authCtrl.loginWithJwt);
router.post('/auth/sync', authLimiter, authenticate, authCtrl.syncProfile);
router.get('/auth/me', authenticate, authCtrl.getMe);

router.get('/users/overview', authenticate, authCtrl.getCustomerOverview);
router.patch('/users/profile', authenticate, validate(profileUpdateSchema), authCtrl.updateProfile);
router.post('/users/avatar', authenticate, uploadPublicImage.single('avatar'), authCtrl.uploadCustomerAvatar);
router.post('/users/change-password', authenticate, authCtrl.changeCustomerPassword);
router.get('/users/devices', authenticate, authCtrl.getLoginDevices);
router.get('/users/notifications', authenticate, authCtrl.getNotifications);
router.patch('/users/notifications/:id/read', authenticate, authCtrl.markNotificationRead);

// ==================== /api/categories ====================
router.get('/categories', optionalAuth, prodCtrl.listCategories);
router.get('/categories/:slug', prodCtrl.getCategoryBySlug);
router.post('/categories', authenticate, requirePermission('categories.manage'), validate(categorySchema), prodCtrl.createCategory);
router.put('/categories/:id', authenticate, requirePermission('categories.manage'), prodCtrl.updateCategory);
router.delete('/categories/:id', authenticate, requirePermission('categories.manage'), prodCtrl.deleteCategory);

// ==================== /api/products ====================
router.get('/products', optionalAuth, prodCtrl.listProducts);
router.get('/products/:slug', optionalAuth, prodCtrl.getProductBySlug);
router.post('/products', authenticate, requirePermission('products.manage'), validate(productSchema), prodCtrl.createProduct);
router.put('/products/:id', authenticate, requirePermission('products.manage'), prodCtrl.updateProduct);
router.delete('/products/:id', authenticate, requirePermission('products.manage'), prodCtrl.deleteProduct);
router.post('/products/:id/reviews', optionalAuth, validate(reviewSchema), prodCtrl.createProductReview);

// ==================== /api/cart & /api/wishlist ====================
router.get('/cart', optionalAuth, cartCtrl.getCart);
router.post('/cart/items', optionalAuth, validate(cartAddSchema), cartCtrl.addToCart);
router.patch('/cart/items/:itemId', optionalAuth, cartCtrl.updateCartItem);
router.delete('/cart/items/:itemId', optionalAuth, cartCtrl.removeCartItem);
router.delete('/cart', optionalAuth, cartCtrl.clearCart);

router.get('/wishlist', authenticate, cartCtrl.getWishlist);
router.post('/wishlist/toggle', authenticate, cartCtrl.toggleWishlist);

// ==================== /api/checkout, /api/orders, /api/payments ====================
router.post('/checkout/preview', optionalAuth, orderCtrl.previewCheckout);
router.post('/checkout', sensitiveLimiter, optionalAuth, validate(checkoutSchema), orderCtrl.createCheckoutOrder);

router.get('/orders/track', orderCtrl.trackOrderPublic);
router.get('/orders', authenticate, orderCtrl.listCustomerOrders);
router.get('/orders/:id', authenticate, orderCtrl.getOrderDetail);
router.get('/admin/orders', authenticate, requirePermission('orders.manage'), orderCtrl.listAdminOrders);
router.patch('/admin/orders/:id', authenticate, requirePermission('orders.manage'), orderCtrl.updateAdminOrder);

router.get('/payments', authenticate, requirePermission('payments.manage'), orderCtrl.listAdminPayments);
router.post('/payments/verify', authenticate, requirePermission('payments.manage'), orderCtrl.adminVerifyPayment);
router.post('/payments/refund', authenticate, requirePermission('payments.manage'), orderCtrl.createRefund);
router.post('/payments/callback/sslcommerz/success', orderCtrl.sslcommerzSuccessCallback);
router.post('/payments/callback/sslcommerz/fail', orderCtrl.sslcommerzFailCancelCallback);
router.post('/payments/callback/sslcommerz/cancel', orderCtrl.sslcommerzFailCancelCallback);
router.post('/payments/webhook/:gateway', orderCtrl.verifiedWebhookHandler);

// ==================== /api/downloads, /api/subscriptions, /api/licenses ====================
router.get('/downloads', authenticate, fulfillCtrl.listCustomerDownloads);
router.get('/downloads/:id/url', sensitiveLimiter, authenticate, fulfillCtrl.generateSignedDownloadUrl);
router.get('/admin/deliveries', authenticate, requirePermission('deliveries.manage'), fulfillCtrl.listAdminAssetsAndDeliveries);
router.post(
  '/admin/assets/upload',
  authenticate,
  requirePermission('deliveries.manage'),
  uploadDigitalAsset.single('file'),
  fulfillCtrl.adminUploadProductAsset
);
router.patch('/admin/deliveries/:id', authenticate, requirePermission('deliveries.manage'), fulfillCtrl.adminManualFulfillDelivery);
router.patch('/admin/downloads/:id/revoke', authenticate, requirePermission('deliveries.manage'), fulfillCtrl.adminToggleDownloadRevoke);

router.get('/subscriptions', authenticate, fulfillCtrl.listCustomerSubscriptions);
router.get('/admin/subscriptions', authenticate, requirePermission('subscriptions.manage'), fulfillCtrl.listAdminSubscriptions);
router.patch('/admin/subscriptions/:id', authenticate, requirePermission('subscriptions.manage'), fulfillCtrl.updateAdminSubscription);

router.get('/licenses', authenticate, fulfillCtrl.listCustomerLicenses);
router.get('/admin/licenses', authenticate, requirePermission('licenses.manage'), fulfillCtrl.listAdminLicenses);
router.post('/admin/licenses', authenticate, requirePermission('licenses.manage'), fulfillCtrl.adminCreateOrBulkLicenses);
router.patch('/admin/licenses/:id', authenticate, requirePermission('licenses.manage'), fulfillCtrl.adminUpdateLicense);

// ==================== /api/coupons, /api/support, /api/blog ====================
router.post('/coupons/validate', optionalAuth, engageCtrl.validateCouponPublic);
router.get('/coupons', authenticate, requirePermission('coupons.manage'), engageCtrl.listAdminCoupons);
router.post('/coupons', authenticate, requirePermission('coupons.manage'), validate(couponSchema), engageCtrl.createCoupon);
router.put('/coupons/:id', authenticate, requirePermission('coupons.manage'), engageCtrl.updateCoupon);
router.delete('/coupons/:id', authenticate, requirePermission('coupons.manage'), engageCtrl.deleteCoupon);

router.get('/support', authenticate, engageCtrl.listSupportTickets);
router.get('/support/:id', authenticate, engageCtrl.getSupportTicketDetail);
router.post('/support', authenticate, validate(ticketSchema), engageCtrl.createSupportTicket);
router.post('/support/:id/reply', authenticate, engageCtrl.replySupportTicket);
router.patch('/support/:id', authenticate, requirePermission('support.manage'), engageCtrl.updateSupportTicketStatus);

router.get('/blog', optionalAuth, engageCtrl.listBlogPosts);
router.get('/blog/:slug', optionalAuth, engageCtrl.getBlogPostBySlug);
router.post('/blog', authenticate, requirePermission('content.manage'), validate(blogPostSchema), engageCtrl.createBlogPost);
router.put('/blog/:id', authenticate, requirePermission('content.manage'), engageCtrl.updateBlogPost);
router.delete('/blog/:id', authenticate, requirePermission('content.manage'), engageCtrl.deleteBlogPost);

// ==================== /api/homepage, /api/seo, /api/settings, /api/admin, /api/reports ====================
router.get('/homepage', adminCtrl.getHomepagePayload);
router.post('/newsletter', adminCtrl.subscribeNewsletter);
router.post('/contact', adminCtrl.submitContactForm);

router.get('/admin/homepage', authenticate, requirePermission('content.manage'), adminCtrl.getAdminHomepageResources);
router.post('/admin/homepage/banners', authenticate, requirePermission('content.manage'), adminCtrl.upsertBanner);
router.delete('/admin/homepage/banners/:id', authenticate, requirePermission('content.manage'), adminCtrl.deleteBanner);
router.patch('/admin/homepage/sections/:id', authenticate, requirePermission('content.manage'), adminCtrl.updateHomepageSection);
router.post('/admin/homepage/faqs', authenticate, requirePermission('content.manage'), adminCtrl.upsertFaq);
router.delete('/admin/homepage/faqs/:id', authenticate, requirePermission('content.manage'), adminCtrl.deleteFaq);
router.post('/admin/homepage/testimonials', authenticate, requirePermission('content.manage'), adminCtrl.upsertTestimonial);
router.delete('/admin/homepage/testimonials/:id', authenticate, requirePermission('content.manage'), adminCtrl.deleteTestimonial);

router.get('/seo', adminCtrl.listSeoMetadata);
router.get('/seo/sitemap', adminCtrl.getSitemapData);
router.get('/seo/:pageKey', adminCtrl.getSeoByKey);
router.put('/seo', authenticate, requirePermission('seo.manage'), adminCtrl.upsertSeoMetadata);

router.get('/settings/public', adminCtrl.getPublicSettings);
router.get('/settings', authenticate, requirePermission('settings.manage'), adminCtrl.getAdminSettings);
router.put('/settings', authenticate, requirePermission('settings.manage'), adminCtrl.updateAdminSetting);

router.get('/admin/overview', authenticate, requireAdmin, adminCtrl.getAdminOverview);
router.get('/admin/customers', authenticate, requirePermission('customers.manage'), adminCtrl.listAdminCustomers);
router.patch('/admin/customers/:id', authenticate, requirePermission('customers.manage'), adminCtrl.updateAdminCustomer);
router.patch('/admin/customers/:id/status', authenticate, requirePermission('customers.manage'), adminCtrl.updateCustomerStatus);
router.get('/admin/roles', authenticate, requirePermission('roles.manage'), adminCtrl.listRolesAndAuditLogs);
router.post('/admin/roles/assign', authenticate, requirePermission('roles.manage'), adminCtrl.assignUserRole);
router.post(
  '/admin/uploads/image',
  authenticate,
  requireAdmin,
  uploadPublicImage.single('image'),
  adminCtrl.uploadPublicImageHandler
);

router.get('/reports', authenticate, requirePermission('reports.view'), adminCtrl.getAdminReports);
router.post('/analytics/visit', adminCtrl.trackPageVisit);

// ==================== /api/chat (LIVE PRE-PURCHASE CHAT & NOTIFICATIONS) ====================
router.post('/chat/send', optionalAuth, chatCtrl.sendVisitorChatMessage);
router.post('/chat/:sessionId/typing', optionalAuth, chatCtrl.setChatTyping);
router.get('/chat/my/sessions', authenticate, chatCtrl.getCustomerLiveChats);
router.get('/chat/:sessionId', chatCtrl.getVisitorChatMessages);
router.get('/admin/chats', authenticate, requireAdmin, chatCtrl.listAdminLiveChats);
router.post('/admin/chats/:sessionId/reply', authenticate, requireAdmin, chatCtrl.replyAdminLiveChat);
router.get('/admin/notifications', authenticate, requireAdmin, chatCtrl.getAdminSupportNotifications);

export default router;
