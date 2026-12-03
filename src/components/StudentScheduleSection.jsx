'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function StudentScheduleSection({ userId }) {
  // Academic Info State
  const [course, setCourse] = useState('BS Information Technology');
  const [yearLevel, setYearLevel] = useState('1st Year');
  const [semester, setSemester] = useState('1st Semester');
  const [isEditingAcademic, setIsEditingAcademic] = useState(false);
  const [savingAcademic, setSavingAcademic] = useState(false);

  // Schedule & Add State
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [schedules, setSchedules] = useState([]);
  const [subject, setSubject] = useState('');
  const [room, setRoom] = useState('');
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('10:00');
  const [savingSubject, setSavingSubject] = useState(false);

  // Inline Edit Subject State
  const [editingId, setEditingId] = useState(null);
  const [editSubject, setEditSubject] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [updatingSubject, setUpdatingSubject] = useState(false);

  // Alerts & Errors
  const [errorMsg, setErrorMsg] = useState(null);
  const [notifPermission, setNotifPermission] = useState('default');
  const [alertsPaused, setAlertsPaused] = useState(false);
  const [bannerAlert, setBannerAlert] = useState(null);
  const notifiedKeysRef = useRef(new Set());

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
    }

    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    if (DAYS.includes(todayName)) setSelectedDay(todayName);

    async function loadStudentData() {
      if (!userId) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('course, year_level, semester')
        .eq('id', userId)
        .single();

      if (profile) {
        if (profile.course) setCourse(profile.course);
        if (profile.year_level) setYearLevel(profile.year_level);
        if (profile.semester) setSemester(profile.semester);
      }

      const { data: schedData, error } = await supabase
        .from('schedules')
        .select('*')
        .eq('user_id', userId)
        .order('start_time', { ascending: true });

      if (error) {
        setErrorMsg('Could not load schedules: ' + error.message);
      } else if (schedData) {
        setSchedules(schedData);
      }
    }

    loadStudentData();
  }, [userId]);

  // 10-Minute Pre-Class Alert Check
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const today = now.toLocaleDateString('en-US', { weekday: 'long' });
      const dateStamp = now.toISOString().slice(0, 10);
      const targetTime = new Date(now.getTime() + 10 * 60000);
      const targetHHMM = targetTime.toTimeString().slice(0, 5);

      if (alertsPaused) return;

      schedules.forEach((item) => {
        const alertKey = `${dateStamp}-${item.id}`;
        if (
          item.notify_enabled &&
          item.day_of_week === today &&
          item.start_time.slice(0, 5) === targetHHMM &&
          !notifiedKeysRef.current.has(alertKey)
        ) {
          notifiedKeysRef.current.add(alertKey);
          const msg = `${item.subject_name} starts in 10 mins (${item.start_time.slice(0, 5)})${
            item.room ? ` • Room ${item.room}` : ''
          }`;

          setBannerAlert(msg);

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification('Upcoming Class Reminder', {
              body: msg,
              icon: '/icon-192x192.png',
            });
          }
        }

        const nowTime = new Date();
        const todayName = nowTime.toLocaleDateString('en-US', { weekday: 'long' });
        const todayStamp = nowTime.toISOString().slice(0, 10);
        const currentHHMM = nowTime.toTimeString().slice(0, 5);
        const endHHMM = (item.end_time || '').slice(0, 5);
        const doneKey = `done-${todayStamp}-${item.id}`;

        if (
          item.notify_enabled &&
          item.day_of_week === todayName &&
          endHHMM &&
          currentHHMM >= endHHMM &&
          !notifiedKeysRef.current.has(doneKey)
        ) {
          notifiedKeysRef.current.add(doneKey);
          const doneMsg = `You're done with ${item.subject_name} (${endHHMM})!`;
          setBannerAlert(doneMsg);

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification('Class Completed', {
              body: doneMsg,
              icon: '/icon-192x192.png',
            });
          }
        }
      });
    }, 15000);

    return () => clearInterval(interval);
  }, [schedules, alertsPaused]);

  async function handleSaveAcademic() {
    setSavingAcademic(true);
    setErrorMsg(null);
    const { error } = await supabase
      .from('profiles')
      .update({ course, year_level: yearLevel, semester })
      .eq('id', userId);

    setSavingAcademic(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      setIsEditingAcademic(false);
    }
  }

  async function enableNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      alert('On iPhone, tap Share → Add to Home Screen first, then open Catampo from your Home Screen icon to enable notifications.');
      return;
    }
    if (Notification.permission === 'granted') {
      setAlertsPaused((prev) => !prev);
      setNotifPermission('granted');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    setAlertsPaused(false);
  }

  async function handleAddSchedule(e) {
    e.preventDefault();
    if (!subject.trim()) return;
    setSavingSubject(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from('schedules')
      .insert({
        user_id: userId,
        day_of_week: selectedDay,
        subject_name: subject.trim(),
        room: room.trim(),
        start_time: startTime,
        end_time: endTime,
        notify_enabled: true,
      })
      .select()
      .single();

    setSavingSubject(false);
    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setSchedules((prev) =>
        [...prev, data].sort((a, b) => a.start_time.localeCompare(b.start_time))
      );
      setSubject('');
      setRoom('');
    }
  }

  function startEditingSubject(item) {
    setEditingId(item.id);
    setEditSubject(item.subject_name);
    setEditRoom(item.room || '');
    setEditStartTime(item.start_time.slice(0, 5));
    setEditEndTime(item.end_time.slice(0, 5));
  }

  async function handleUpdateSubject(id) {
    if (!editSubject.trim()) return;
    setUpdatingSubject(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from('schedules')
      .update({
        subject_name: editSubject.trim(),
        room: editRoom.trim(),
        start_time: editStartTime,
        end_time: editEndTime,
      })
      .eq('id', id)
      .select()
      .single();

    setUpdatingSubject(false);
    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setSchedules((prev) =>
        prev
          .map((item) => (item.id === id ? data : item))
          .sort((a, b) => a.start_time.localeCompare(b.start_time))
      );
      setEditingId(null);
    }
  }

  async function toggleClassNotify(id, current) {
    setSchedules((prev) =>
      prev.map((item) => (item.id === id ? { ...item, notify_enabled: !current } : item))
    );
    const { error } = await supabase
      .from('schedules')
      .update({ notify_enabled: !current })
      .eq('id', id);

    if (error) setErrorMsg(error.message);
  }

  async function deleteSchedule(item) {
    const label = item?.subject_name || 'this subject';
    const ok =
      typeof window !== 'undefined'
        ? window.confirm(`Are you sure you want to delete "${label}"?`)
        : true;
    if (!ok) return;

    const id = item.id;
    setSchedules((prev) => prev.filter((row) => row.id !== id));
    const { error } = await supabase.from('schedules').delete().eq('id', id);
    if (error) setErrorMsg(error.message);
  }

  const daySchedules = schedules.filter((s) => s.day_of_week === selectedDay);

  return (
    <div className="space-y-4 p-4">
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {bannerAlert && (
        <div className="flex items-center justify-between rounded-xl bg-[#165DFC] px-4 py-3 text-white shadow-sm">
          <p className="text-xs font-medium">{bannerAlert}</p>
          <button type="button" onClick={() => setBannerAlert(null)} className="ml-3 text-xs font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Academic Info Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between mb-1.5">
          <h3 className="text-base font-bold text-gray-900">Academic Info</h3>
          <button
            type="button"
            onClick={() => setIsEditingAcademic(!isEditingAcademic)}
            className="rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#165DFC] hover:bg-blue-100 transition"
          >
            {isEditingAcademic ? 'Cancel' : 'Edit Year / Course'}
          </button>
        </div>

        {!isEditingAcademic ? (
          <div>
            <p className="text-sm font-semibold text-gray-900">{course}</p>
            <p className="mt-0.5 text-xs text-gray-600">
              {yearLevel} • {semester}
            </p>
          </div>
        ) : (
          <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Course</label>
              <input
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#165DFC] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Year Level</label>
                <select
                  value={yearLevel}
                  onChange={(e) => setYearLevel(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#165DFC] focus:outline-none"
                >
                  <option>1st Year</option>
                  <option>2nd Year</option>
                  <option>3rd Year</option>
                  <option>4th Year</option>
                  <option>5th Year</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Semester</label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#165DFC] focus:outline-none"
                >
                  <option>1st Semester</option>
                  <option>2nd Semester</option>
                  <option>Summer</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveAcademic}
              disabled={savingAcademic}
              className="w-full rounded-lg bg-[#165DFC] py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition disabled:opacity-60"
            >
              {savingAcademic ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      {/* Daily Class Schedule Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-gray-900">Daily Class Schedule</h3>
          <button
            type="button"
            onClick={enableNotifications}
            className="rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#165DFC] hover:bg-blue-100 transition"
          >
            {notifPermission === 'granted' ? (alertsPaused ? 'Alerts Paused • Tap ON' : 'Alerts ON • Per Subject') : 'Enable Alerts'}
          </button>
        </div>

        {/* Day Selector Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-2">
          {DAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => {
                setSelectedDay(day);
                setEditingId(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                selectedDay === day
                  ? 'bg-[#165DFC] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {day.slice(0, 3)}
            </button>
          ))}
        </div>

        {/* Subject Cards */}
        <div className="mt-3 space-y-2.5">
          {daySchedules.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 py-5 text-center text-xs text-gray-400">
              No subjects added for {selectedDay} yet.
            </p>
          ) : (
            daySchedules.map((item) =>
              editingId === item.id ? (
                <div
                  key={item.id}
                  className="space-y-2.5 rounded-xl border border-[#165DFC] bg-blue-50/30 p-3.5"
                >
                  <p className="text-xs font-bold text-[#165DFC]">Edit Subject ({selectedDay})</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editSubject}
                      onChange={(e) => setEditSubject(e.target.value)}
                      placeholder="Subject name"
                      className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={editRoom}
                      onChange={(e) => setEditRoom(e.target.value)}
                      placeholder="Room"
                      className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={editStartTime}
                      onChange={(e) => setEditStartTime(e.target.value)}
                      className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
                    />
                    <input
                      type="time"
                      value={editEndTime}
                      onChange={(e) => setEditEndTime(e.target.value)}
                      className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateSubject(item.id)}
                      disabled={updatingSubject}
                      className="flex-1 rounded-lg bg-[#165DFC] py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      {updatingSubject ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-gray-900">{item.subject_name}</p>
                    <p className="text-xs text-gray-500">
                      {item.start_time.slice(0, 5)} – {item.end_time.slice(0, 5)}
                      {item.room ? ` • ${item.room}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleClassNotify(item.id, item.notify_enabled)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        item.notify_enabled
                          ? 'bg-[#EFF6FF] text-[#165DFC]'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {item.notify_enabled ? 'Notify ON' : 'Muted'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditingSubject(item)}
                      className="rounded-lg bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-200"
                      title="Edit subject"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSchedule(item)}
                      className="px-1.5 py-1 text-xs font-semibold text-gray-400 hover:text-red-600"
                      title="Delete subject"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )
            )
          )}
        </div>

        {/* Add Subject Form */}
        <form onSubmit={handleAddSchedule} className="mt-4 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3.5">
          <p className="text-xs font-bold text-gray-800">Add Subject for {selectedDay}</p>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              placeholder="Subject name"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Room (e.g., Lab 3)"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-gray-500 mb-1">Start Time</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-gray-500 mb-1">End Time</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-[#165DFC] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSubject}
            className="w-full rounded-lg bg-[#EFF6FF] py-2.5 text-xs font-semibold text-[#165DFC] hover:bg-blue-100 transition disabled:opacity-60"
          >
            {savingSubject ? 'Adding...' : '+ Add Subject'}
          </button>
        </form>
      </div>
    </div>
  );
}