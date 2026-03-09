import { createClient } from '@supabase/supabase-js'

// Pastikan variable ini ada di Vercel Environment Variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase Environment Variables.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
