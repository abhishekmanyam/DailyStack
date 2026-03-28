import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { clarify, expand, schedule } from '../ai/engine.js';

export default function useAIPipeline({ existingTasks, onTasksCreated }) {
  const [dump, setDump] = useState('');
  const [priorityOverride, setPriorityOverride] = useState(null); // null = let AI decide
  const [phase, setPhase] = useState('dump');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentQ, setCurrentQ] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [chatLog, setChatLog] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const expandAndSchedule = async (dumpText, ans) => {
    try {
      setPhase('processing');
      const expandResult = await expand(dumpText, ans, priorityOverride);

      if (!expandResult.tasks || expandResult.tasks.length === 0) {
        setError('AI could not extract any tasks. Try being more specific.');
        setPhase('dump');
        setLoading(false);
        return null;
      }

      const tasksWithIds = expandResult.tasks.map(t => ({
        ...t,
        id: uuidv4(),
        status: 'pending',
        priority: priorityOverride || t.priority || 'urgent',
        tags: t.tags || [],
        estimatedMinutes: t.estimatedTotalMinutes,
        createdAt: new Date().toISOString(),
        subtasks: (t.subtasks || []).map(s => ({
          ...s,
          id: uuidv4(),
          status: 'pending',
        })),
      }));

      const scheduleResult = await schedule(tasksWithIds, existingTasks);
      const today = new Date().toISOString().split('T')[0];

      if (scheduleResult.scheduledTasks) {
        for (const st of scheduleResult.scheduledTasks) {
          const task = tasksWithIds.find(t => t.id === st.taskId);
          if (!task) continue;
          if (st.subtaskId) {
            const sub = task.subtasks.find(s => s.id === st.subtaskId);
            if (sub) sub.scheduledDate = st.scheduledDate;
          } else if (task.subtasks.length === 0) {
            task.scheduledDate = st.scheduledDate;
          }
        }
      }

      for (const task of tasksWithIds) {
        if (task.subtasks.length > 0) {
          for (const sub of task.subtasks) {
            if (!sub.scheduledDate) sub.scheduledDate = today;
          }
        } else if (!task.scheduledDate) {
          task.scheduledDate = today;
        }
      }

      setPhase('done');
      setLoading(false);
      onTasksCreated(tasksWithIds);
      return tasksWithIds;
    } catch (err) {
      console.error(err);
      setError('Failed to process tasks. Please try again.');
      setPhase('dump');
      setLoading(false);
      return null;
    }
  };

  const handleProcess = async () => {
    if (!dump.trim()) return;
    setLoading(true);
    setError(null);

    try {
      setPhase('clarifying');
      const clarifyResult = await clarify(dump);

      if (clarifyResult.questions && clarifyResult.questions.length > 0) {
        setQuestions(clarifyResult.questions);
        setChatLog([{ role: 'ai', text: clarifyResult.questions[0] }]);
        setPhase('answering');
        setCurrentQ(0);
        setLoading(false);
        return;
      }

      await expandAndSchedule(dump, null);
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Check your API key and try again.');
      setPhase('dump');
      setLoading(false);
    }
  };

  const handleAnswer = async () => {
    if (!answerInput.trim()) return;

    const newAnswers = { ...answers, [questions[currentQ]]: answerInput };
    setAnswers(newAnswers);
    setChatLog(prev => [...prev, { role: 'user', text: answerInput }]);
    setAnswerInput('');

    const nextQ = currentQ + 1;
    if (nextQ < questions.length) {
      setCurrentQ(nextQ);
      setChatLog(prev => [...prev, { role: 'ai', text: questions[nextQ] }]);
    } else {
      setLoading(true);
      await expandAndSchedule(dump, newAnswers);
    }
  };

  const handleSkip = async () => {
    setLoading(true);
    await expandAndSchedule(dump, answers);
  };

  const reset = () => {
    setDump('');
    setPriorityOverride(null);
    setPhase('dump');
    setQuestions([]);
    setAnswers({});
    setCurrentQ(0);
    setAnswerInput('');
    setChatLog([]);
    setLoading(false);
    setError(null);
  };

  return {
    dump, setDump,
    priorityOverride, setPriorityOverride,
    phase, questions, currentQ,
    answerInput, setAnswerInput,
    chatLog, loading, error,
    handleProcess, handleAnswer, handleSkip, reset,
  };
}
