import type { SupabaseClient } from '@supabase/supabase-js';

export type PostChannel = 'facebook' | 'whatsapp';
export type PostStatus = 'draft' | 'scheduled' | 'published' | 'failed';

export const POST_CHANNELS: readonly PostChannel[] = ['facebook', 'whatsapp'] as const;
export const POST_STATUSES: readonly PostStatus[] = [
  'draft',
  'scheduled',
  'published',
  'failed',
] as const;

export interface PostRow {
  id: string;
  title: string;
  content: string;
  channels: PostChannel[];
  status: PostStatus;
  scheduled_for: string | null;
  meta_post_id: string | null;
  whatsapp_message_id: string | null;
  calendar_event_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePostInput {
  title: string;
  content: string;
  channels: PostChannel[];
  scheduled_for?: string | null;
}

export interface UpdatePostInput {
  title?: string;
  content?: string;
  channels?: PostChannel[];
  status?: PostStatus;
  scheduled_for?: string | null;
  meta_post_id?: string | null;
  whatsapp_message_id?: string | null;
  calendar_event_id?: string | null;
}

/** Valida canales permitidos (fase 1: solo Facebook y WhatsApp). */
export function isValidChannel(value: unknown): value is PostChannel {
  return value === 'facebook' || value === 'whatsapp';
}

export function normalizeChannels(input: unknown): PostChannel[] {
  if (!Array.isArray(input)) return [];
  const set = new Set<PostChannel>();
  for (const item of input) {
    if (isValidChannel(item)) set.add(item);
  }
  return Array.from(set);
}

export async function listPosts(supabase: SupabaseClient): Promise<PostRow[]> {
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .order('scheduled_for', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as PostRow[];
}

export async function getPost(supabase: SupabaseClient, id: string): Promise<PostRow | null> {
  const { data, error } = await supabase.from('posts').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as PostRow) ?? null;
}

export async function createPost(
  supabase: SupabaseClient,
  input: CreatePostInput,
  createdBy: string,
): Promise<PostRow> {
  const { data, error } = await supabase
    .from('posts')
    .insert({
      title: input.title,
      content: input.content,
      channels: input.channels,
      status: 'draft',
      scheduled_for: input.scheduled_for ?? null,
      created_by: createdBy,
    })
    .select()
    .single();

  if (error) throw error;
  return data as PostRow;
}

export async function updatePost(
  supabase: SupabaseClient,
  id: string,
  input: UpdatePostInput,
): Promise<PostRow> {
  const { data, error } = await supabase
    .from('posts')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as PostRow;
}

export async function deletePost(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}
