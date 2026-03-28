import supabase from '../lib/supabase.js';

export async function loadVillainSettings(userId) {
  const { data, error } = await supabase
    .from('villain_settings')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('loadVillainSettings error:', error);
  }
  if (!data) return null;

  return {
    nemesisName: data.nemesis_name,
    nemesisEmail: data.nemesis_email,
    nemesisEnabled: data.nemesis_enabled,
    hostageImagePath: data.hostage_image_path,
    hostageLabel: data.hostage_label,
    hostageBlurLevel: data.hostage_blur_level,
    hostageEnabled: data.hostage_enabled,
  };
}

export async function upsertVillainSettings(userId, updates) {
  const dbUpdates = { user_id: userId };
  if ('nemesisName' in updates) dbUpdates.nemesis_name = updates.nemesisName;
  if ('nemesisEmail' in updates) dbUpdates.nemesis_email = updates.nemesisEmail;
  if ('nemesisEnabled' in updates) dbUpdates.nemesis_enabled = updates.nemesisEnabled;
  if ('hostageImagePath' in updates) dbUpdates.hostage_image_path = updates.hostageImagePath;
  if ('hostageLabel' in updates) dbUpdates.hostage_label = updates.hostageLabel;
  if ('hostageBlurLevel' in updates) dbUpdates.hostage_blur_level = updates.hostageBlurLevel;
  if ('hostageEnabled' in updates) dbUpdates.hostage_enabled = updates.hostageEnabled;

  const { error } = await supabase
    .from('villain_settings')
    .upsert(dbUpdates, { onConflict: 'user_id' });

  if (error) console.error('upsertVillainSettings error:', error);
}

export async function uploadHostageImage(userId, file) {
  const ext = file.name.split('.').pop();
  const path = `${userId}/hostage.${ext}`;

  // Remove old image first (ignore errors)
  await supabase.storage.from('hostage-images').remove([path]);

  const { error } = await supabase.storage
    .from('hostage-images')
    .upload(path, file, { upsert: true });

  if (error) {
    console.error('uploadHostageImage error:', error);
    return null;
  }

  return path;
}

export async function removeHostageImage(userId, path) {
  const { error } = await supabase.storage.from('hostage-images').remove([path]);
  if (error) console.error('removeHostageImage error:', error);
}

export function getHostagePublicUrl(path) {
  if (!path) return null;
  const { data } = supabase.storage.from('hostage-images').getPublicUrl(path);
  return data?.publicUrl || null;
}

export async function logShame(userId, taskTitle, nemesisEmail) {
  const { error } = await supabase.from('shame_log').insert({
    user_id: userId,
    task_title: taskTitle,
    nemesis_email: nemesisEmail,
  });
  if (error) console.error('logShame error:', error);
}

export async function loadShameLog(userId, limit = 20) {
  const { data, error } = await supabase
    .from('shame_log')
    .select('*')
    .eq('user_id', userId)
    .order('sent_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('loadShameLog error:', error);
    return [];
  }
  return (data || []).map(row => ({
    id: row.id,
    taskTitle: row.task_title,
    nemesisEmail: row.nemesis_email,
    sentAt: row.sent_at,
  }));
}

export async function invokeShameNotify(userName, nemesisEmail, nemesisName) {
  const { error } = await supabase.functions.invoke('shame-notify', {
    body: { userName, nemesisEmail, nemesisName },
  });
  if (error) console.error('invokeShameNotify error:', error);
}
