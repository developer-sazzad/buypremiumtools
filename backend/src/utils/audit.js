import supabase from '../config/supabase.js';

export async function logAudit({ req, action, entityType, entityId = '', details = {} }) {
  try {
    const actor = req?.user || null;
    await supabase.from('audit_logs').insert({
      actor_id: actor?.id || null,
      actor_email: actor?.email || '',
      action,
      entity_type: entityType,
      entity_id: String(entityId || ''),
      details,
      ip_address: req?.ip || req?.headers?.['x-forwarded-for'] || '',
    });
  } catch (err) {
    // Audit logging should never crash primary operations
    console.error('[AuditLog] Failed to write audit entry:', err.message);
  }
}
