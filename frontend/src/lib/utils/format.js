export function formatPrice(amount, symbol = '৳') {
  const num = Number(amount || 0);
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}${symbol}`;
}

export function formatDate(val) {
  if (!val) return '—';
  return new Date(val).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function getProductPriceRange(product) {
  if (!product) return formatPrice(0);
  if (product.min_price !== undefined && product.max_price !== undefined && product.min_price !== product.max_price) {
    return `${formatPrice(product.min_price)} – ${formatPrice(product.max_price)}`;
  }
  const vars = product.product_variations || [];
  if (vars.length > 1) {
    const prices = vars.map((v) => Number(v.sale_price ?? v.regular_price));
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    if (min !== max) return `${formatPrice(min)} – ${formatPrice(max)}`;
    return formatPrice(min);
  }
  const effective =
    product.sale_price && Number(product.sale_price) < Number(product.regular_price)
      ? product.sale_price
      : product.regular_price;
  return formatPrice(effective);
}

export function getDiscountPercent(regularPrice, salePrice) {
  const reg = Number(regularPrice || 0);
  const sale = Number(salePrice || 0);
  if (!reg || !sale || sale >= reg) return 0;
  return Math.round(((reg - sale) / reg) * 100);
}

export function getCartSessionId() {
  if (typeof window === 'undefined') return '';
  let sid = window.localStorage.getItem('bpt_cart_session');
  if (!sid) {
    sid = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem('bpt_cart_session', sid);
  }
  return sid;
}
