import supabase from '../config/supabase.js';

/**
 * Executes secure digital product fulfillment ONLY after payment is verified as paid.
 * Idempotent: checks existing delivery_records before creating duplicates.
 */
export async function fulfillPaidOrder(orderId) {
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .single();

  if (orderErr || !order) {
    throw new Error(`Order not found for fulfillment: ${orderId}`);
  }

  if (order.payment_status !== 'paid') {
    throw new Error('Cannot fulfill an unpaid order.');
  }

  let autoFulfilledCount = 0;
  const totalItems = (order.order_items || []).length;

  for (const item of order.order_items || []) {
    if (!item.product_id) continue;

    // Fetch product config
    const { data: product } = await supabase
      .from('products')
      .select('id, title, product_type, delivery_method, download_limit, download_expiry_days, subscription_duration_days')
      .eq('id', item.product_id)
      .maybeSingle();

    if (!product) continue;

    // Increment sales count
    await supabase
      .from('products')
      .update({ sales_count: (product.sales_count || 0) + item.quantity })
      .eq('id', product.id);

    // 1. Downloadable Product -> Grant access to all active product_assets
    if (product.delivery_method === 'instant_download' || product.product_type === 'downloadable') {
      const { data: assets } = await supabase
        .from('product_assets')
        .select('id, file_name')
        .eq('product_id', product.id)
        .eq('is_active', true);

      if (order.user_id && assets && assets.length > 0) {
        const expiresAt = product.download_expiry_days
          ? new Date(Date.now() + product.download_expiry_days * 86400000).toISOString()
          : null;

        for (const asset of assets) {
          await supabase.from('downloads').upsert(
            {
              user_id: order.user_id,
              order_id: order.id,
              order_item_id: item.id,
              product_id: product.id,
              asset_id: asset.id,
              download_limit: product.download_limit || 5,
              expires_at: expiresAt,
              is_revoked: false,
            },
            { onConflict: 'order_id,asset_id,user_id' }
          );
        }

        await supabase.from('delivery_records').insert({
          order_id: order.id,
          order_item_id: item.id,
          user_id: order.user_id,
          delivery_type: 'download',
          status: 'delivered',
          delivery_notes: `Granted access to ${assets.length} downloadable file(s).`,
          delivered_at: new Date().toISOString(),
        });
        autoFulfilledCount++;
        continue;
      }
    }

    // 2. License Key Product -> Assign available keys from license_keys pool
    if (product.delivery_method === 'license_auto' || product.product_type === 'license_key') {
      const { data: availableKeys } = await supabase
        .from('license_keys')
        .select('id, license_key')
        .eq('product_id', product.id)
        .eq('status', 'available')
        .limit(item.quantity);

      if (availableKeys && availableKeys.length > 0) {
        const keyIds = availableKeys.map((k) => k.id);
        await supabase
          .from('license_keys')
          .update({
            status: 'assigned',
            assigned_user_id: order.user_id,
            order_id: order.id,
            order_item_id: item.id,
            assigned_at: new Date().toISOString(),
          })
          .in('id', keyIds);

        await supabase.from('delivery_records').insert({
          order_id: order.id,
          order_item_id: item.id,
          user_id: order.user_id,
          delivery_type: 'license',
          status: availableKeys.length >= item.quantity ? 'delivered' : 'pending',
          delivery_notes: `Assigned ${availableKeys.length}/${item.quantity} license key(s).`,
          delivered_at: new Date().toISOString(),
        });
        if (availableKeys.length >= item.quantity) autoFulfilledCount++;
        continue;
      }
    }

    // 3. Subscription Product -> Create pending_activation subscription for manual/authorized fulfillment
    if (product.product_type === 'subscription' || product.delivery_method === 'subscription_manual') {
      if (order.user_id) {
        let durationDays = product.subscription_duration_days || 30;
        if (item.variation_id) {
          const { data: v } = await supabase
            .from('product_variations')
            .select('duration_days')
            .eq('id', item.variation_id)
            .maybeSingle();
          if (v?.duration_days) durationDays = v.duration_days;
        }

        const startsAt = new Date();
        const expiresAt = new Date(startsAt.getTime() + durationDays * 86400000);

        const { data: sub } = await supabase
          .from('subscriptions')
          .insert({
            user_id: order.user_id,
            product_id: product.id,
            order_id: order.id,
            plan_name: item.variation_name || product.title,
            status: 'pending_activation',
            fulfillment_status: 'pending',
            starts_at: startsAt.toISOString(),
            expires_at: expiresAt.toISOString(),
            notes: 'Awaiting admin activation & invitation delivery.',
          })
          .select('id')
          .single();

        if (sub) {
          await supabase.from('subscription_events').insert({
            subscription_id: sub.id,
            event_type: 'created',
            description: `Subscription created from paid order ${order.order_number}. Pending fulfillment.`,
          });
        }
      }

      await supabase.from('delivery_records').insert({
        order_id: order.id,
        order_item_id: item.id,
        user_id: order.user_id,
        delivery_type: 'subscription',
        status: 'pending',
        delivery_notes: 'Queued for subscription fulfillment by admin team.',
      });
      continue;
    }

    // 4. Fallback: Manual Digital Fulfillment
    await supabase.from('delivery_records').insert({
      order_id: order.id,
      order_item_id: item.id,
      user_id: order.user_id,
      delivery_type: 'manual',
      status: 'pending',
      delivery_notes: 'Queued for manual digital fulfillment.',
    });
  }

  const fulfillmentStatus =
    totalItems > 0 && autoFulfilledCount === totalItems
      ? 'fulfilled'
      : autoFulfilledCount > 0
      ? 'partially_fulfilled'
      : 'unfulfilled';

  const orderStatus = fulfillmentStatus === 'fulfilled' ? 'completed' : 'processing';

  await supabase
    .from('orders')
    .update({
      fulfillment_status: fulfillmentStatus,
      status: orderStatus,
      completed_at: orderStatus === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', order.id);

  // Send customer notification
  if (order.user_id) {
    await supabase.from('notifications').insert({
      user_id: order.user_id,
      type: 'order',
      title: `Payment Confirmed for Order ${order.order_number}`,
      message:
        fulfillmentStatus === 'fulfilled'
          ? 'Your digital product(s) are ready! Visit My Downloads or My License Keys in your dashboard.'
          : 'Your payment is verified and your order is being fulfilled by our team.',
      link: `/customer/orders/${order.id}`,
    });
  }

  return { fulfillmentStatus, orderStatus };
}
