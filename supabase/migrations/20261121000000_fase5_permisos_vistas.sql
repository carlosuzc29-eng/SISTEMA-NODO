-- =====================================================================
-- NODO 26 — FASE 5: PERMISOS DE VISIBILIDAD POR USUARIO
-- =====================================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS permisos_vistas TEXT[] DEFAULT NULL;
