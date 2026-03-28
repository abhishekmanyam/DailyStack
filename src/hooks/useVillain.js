import { useState, useEffect, useCallback } from 'react';
import {
  loadVillainSettings,
  upsertVillainSettings,
  uploadHostageImage as uploadImage,
  removeHostageImage,
  logShame,
  loadShameLog,
  invokeShameNotify,
} from '../store/villain-store.js';

export default function useVillain(userId) {
  const [settings, setSettings] = useState(null);
  const [shameLog, setShameLog] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    Promise.all([
      loadVillainSettings(userId),
      loadShameLog(userId),
    ]).then(([s, log]) => {
      setSettings(s);
      setShameLog(log);
      setLoading(false);
    });
  }, [userId]);

  const updateSettings = useCallback(async (updates) => {
    await upsertVillainSettings(userId, updates);
    setSettings(prev => ({ ...prev, ...updates }));
  }, [userId]);

  const uploadHostage = useCallback(async (file) => {
    const path = await uploadImage(userId, file);
    if (path) {
      await upsertVillainSettings(userId, {
        hostageImagePath: path,
        hostageBlurLevel: 100,
        hostageEnabled: true,
      });
      setSettings(prev => ({
        ...prev,
        hostageImagePath: path,
        hostageBlurLevel: 100,
        hostageEnabled: true,
      }));
    }
    return path;
  }, [userId]);

  const removeHostage = useCallback(async () => {
    if (settings?.hostageImagePath) {
      await removeHostageImage(userId, settings.hostageImagePath);
    }
    await upsertVillainSettings(userId, {
      hostageImagePath: null,
      hostageBlurLevel: 100,
      hostageEnabled: false,
    });
    setSettings(prev => ({
      ...prev,
      hostageImagePath: null,
      hostageBlurLevel: 100,
      hostageEnabled: false,
    }));
  }, [userId, settings?.hostageImagePath]);

  const adjustBlur = useCallback(async (delta) => {
    if (!settings) return;
    const current = settings.hostageBlurLevel ?? 100;
    const newLevel = Math.max(0, Math.min(100, current + delta));

    await upsertVillainSettings(userId, { hostageBlurLevel: newLevel });
    setSettings(prev => ({ ...prev, hostageBlurLevel: newLevel }));
  }, [userId, settings]);

  const sendShame = useCallback(async (userName, taskTitle) => {
    if (!settings?.nemesisEmail) return;
    // Fire and forget — don't block the skip flow
    invokeShameNotify(userName, settings.nemesisEmail, settings.nemesisName);
    logShame(userId, taskTitle, settings.nemesisEmail);
    setShameLog(prev => [{
      id: Date.now().toString(),
      taskTitle,
      nemesisEmail: settings.nemesisEmail,
      sentAt: new Date().toISOString(),
    }, ...prev]);
  }, [userId, settings?.nemesisEmail, settings?.nemesisName]);

  return { settings, shameLog, loading, updateSettings, uploadHostage, removeHostage, adjustBlur, sendShame };
}
