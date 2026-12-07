import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const STORAGE_KEY = 'cogniplan_focus_timer_v1';
const FocusContext = createContext(null);

export const formatTimerDisplay = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || !saved.activeTask) return null;

    let timeLeft = Number(saved.timeLeft) || 0;
    let elapsedSeconds = Number(saved.elapsedSeconds) || 0;
    let isRunning = Boolean(saved.isRunning);

    if (isRunning && saved.lastTickAt) {
      const deltaSec = Math.max(0, Math.floor((Date.now() - saved.lastTickAt) / 1000));
      const actualTick = Math.min(timeLeft, deltaSec);
      timeLeft = Math.max(0, timeLeft - deltaSec);
      elapsedSeconds += actualTick;
      if (timeLeft === 0) isRunning = false;
    }

    return {
      activeTask: saved.activeTask,
      durationMinutes: Number(saved.durationMinutes) || 25,
      previousLoggedMinutes: Number(saved.previousLoggedMinutes) || 0,
      timeLeft,
      elapsedSeconds,
      isRunning
    };
  } catch {
    return null;
  }
}

export const FocusProvider = ({ children }) => {
  const restored = useRef(loadInitialState()).current;

  const [activeTask, setActiveTask] = useState(restored?.activeTask || null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(restored?.durationMinutes || 25);
  const [previousLoggedMinutes, setPreviousLoggedMinutes] = useState(restored?.previousLoggedMinutes || 0);
  const [timeLeft, setTimeLeft] = useState(restored?.timeLeft ?? 25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(restored?.elapsedSeconds || 0);
  const [isRunning, setIsRunning] = useState(restored?.isRunning || false);
  const [autoPopout, setAutoPopout] = useState(true);
  const [pipWindow, setPipWindow] = useState(null);

  // Persist timer state to localStorage on changes
  useEffect(() => {
    if (!activeTask) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        activeTask,
        durationMinutes,
        previousLoggedMinutes,
        timeLeft,
        elapsedSeconds,
        isRunning,
        lastTickAt: Date.now()
      })
    );
  }, [activeTask, durationMinutes, previousLoggedMinutes, timeLeft, elapsedSeconds, isRunning]);

  // Countdown interval
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  // Live Browser Tab Title while timer is running
  useEffect(() => {
    if (activeTask && isRunning) {
      document.title = `${formatTimerDisplay(timeLeft)} • ${activeTask.title} | CogniPlan AI`;
    } else {
      document.title = 'CogniPlan AI';
    }
    return () => {
      document.title = 'CogniPlan AI';
    };
  }, [activeTask, isRunning, timeLeft]);

  const openTimerForTask = useCallback((task) => {
    if (!task) return;
    // If clicking the SAME task that's already loaded, just re-open modal without resetting!
    if (activeTask && activeTask.id === task.id) {
      setIsModalOpen(true);
      return;
    }
    const baseDuration = task.estimated_minutes ? Math.min(task.estimated_minutes, 60) : 25;
    const prevMins = Math.max(0, Number(task.actual_minutes) || 0);
    const remainingMins = prevMins < baseDuration ? (baseDuration - prevMins) : 15;

    setActiveTask(task);
    setPreviousLoggedMinutes(prevMins);
    setDurationMinutes(baseDuration);
    setTimeLeft(remainingMins * 60);
    setElapsedSeconds(0);
    setIsRunning(false);
    setIsModalOpen(true);
  }, [activeTask]);

  // Open Always-On-Top Desktop Widget via Document Picture-in-Picture (or mini popup fallback)
  const openDesktopWidget = useCallback(async () => {
    if (pipWindow && !pipWindow.closed) {
      pipWindow.focus();
      return;
    }

    try {
      let win = null;
      if ('documentPictureInPicture' in window) {
        win = await window.documentPictureInPicture.requestWindow({
          width: 360,
          height: 240
        });
      } else {
        win = window.open(
          '',
          'CogniPlanFocusWidget',
          'width=360,height=250,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
        );
      }

      if (!win) return;

      // Inject clean dark styling inside the popped-out widget window
      win.document.title = 'CogniPlan Focus Widget';
      win.document.body.style.margin = '0';
      win.document.body.style.padding = '0';
      win.document.body.style.background = '#0f172a';
      win.document.body.style.color = '#f8fafc';
      win.document.body.style.fontFamily =
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      win.document.body.style.overflow = 'hidden';

      win.addEventListener('pagehide', () => setPipWindow(null));
      win.addEventListener('beforeunload', () => setPipWindow(null));
      setPipWindow(win);
    } catch (err) {
      console.warn('Could not open desktop widget:', err.message);
    }
  }, [pipWindow]);

  const minimizeModal = useCallback(() => {
    setIsModalOpen(false);
    if (isRunning && autoPopout && (!pipWindow || pipWindow.closed)) {
      openDesktopWidget();
    }
  }, [isRunning, autoPopout, pipWindow, openDesktopWidget]);

  const expandModal = useCallback(() => {
    if (activeTask) setIsModalOpen(true);
  }, [activeTask]);

  const toggleRun = useCallback(() => {
    setIsRunning((prev) => !prev);
  }, []);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    const remainingMins = previousLoggedMinutes < durationMinutes
      ? (durationMinutes - previousLoggedMinutes)
      : 15;
    setTimeLeft(remainingMins * 60);
    setElapsedSeconds(0);
  }, [durationMinutes, previousLoggedMinutes]);

  const setDuration = useCallback((mins) => {
    setIsRunning(false);
    setDurationMinutes(mins);
    const remainingMins = previousLoggedMinutes < mins ? (mins - previousLoggedMinutes) : mins;
    setTimeLeft(remainingMins * 60);
    setElapsedSeconds(0);
  }, [previousLoggedMinutes]);

  const clearTimer = useCallback(() => {
    setIsRunning(false);
    setIsModalOpen(false);
    setActiveTask(null);
    setPreviousLoggedMinutes(0);
    setElapsedSeconds(0);
    localStorage.removeItem(STORAGE_KEY);
    if (pipWindow && !pipWindow.closed) {
      pipWindow.close();
      setPipWindow(null);
    }
  }, [pipWindow]);

  // Attempt automatic desktop pop-out when browser tab is minimized/hidden while running
  useEffect(() => {
    if (!activeTask || !isRunning || !autoPopout) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && (!pipWindow || pipWindow.closed)) {
        openDesktopWidget();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Register Chrome MediaSession enterpictureinpicture handler when supported
    try {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.setActionHandler('enterpictureinpicture', () => {
          if (!pipWindow || pipWindow.closed) openDesktopWidget();
        });
      }
    } catch (_) {
      // Ignore if browser doesn't support enterpictureinpicture action
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      try {
        if ('mediaSession' in navigator) {
          navigator.mediaSession.setActionHandler('enterpictureinpicture', null);
        }
      } catch (_) {}
    };
  }, [activeTask, isRunning, autoPopout, pipWindow, openDesktopWidget]);

  return (
    <FocusContext.Provider
      value={{
        activeTask,
        isModalOpen,
        durationMinutes,
        previousLoggedMinutes,
        timeLeft,
        elapsedSeconds,
        isRunning,
        autoPopout,
        setAutoPopout,
        pipWindow,
        openTimerForTask,
        minimizeModal,
        expandModal,
        toggleRun,
        resetTimer,
        setDuration,
        clearTimer,
        openDesktopWidget
      }}
    >
      {children}
    </FocusContext.Provider>
  );
};

export const useFocus = () => useContext(FocusContext);
