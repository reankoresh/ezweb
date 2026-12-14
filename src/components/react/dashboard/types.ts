export type Channel = 'facebook' | 'whatsapp';
export type PostStatus = 'draft' | 'scheduled' | 'published' | 'failed';

export interface Post {
  id: string;
  title: string;
  content: string;
  channels: Channel[];
  status: PostStatus;
  scheduled_for: string | null;
  meta_post_id: string | null;
  whatsapp_message_id: string | null;
  calendar_event_id: string | null;
  created_at: string;
}
