import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Sparkles,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Edit,
} from 'lucide-react';

interface LocalMeeting {
  id: string;
  title: string;
  time: string;
  date: string;
  topic?: string;
  preMeetingSummary?: string;
  postMeetingInfo?: string;
  postMeetingSummary?: string;
}

const DEFAULT_MEETINGS: LocalMeeting[] = [
  {
    id: 'm1',
    title: 'Project Kickoff & Requirements Sync',
    time: '10:00',
    date: new Date().toISOString().split('T')[0],
    topic: 'Strata Form pre-fill settings mapping',
    preMeetingSummary: `### Pre-Meeting Summary (15 Min Brief)

**Submitted Topic:** Strata Form pre-fill settings mapping

---

##### Context & Past Decisions
* **Focus Area:** Discussing the dynamic field mapping rules before kickoff.
* **Past Decision:** Form mapping must search keys case-insensitively and avoid overwriting typed content.

---

##### Key Discussion Points
1. Finalize basic details field identifiers.
2. Verify photo upload LocalStorage serialization limits.`,
    postMeetingInfo:
      'Agreed to use base64 data URLs for profile photos and map Name, Mother Name, Father Name, and Occupation.',
    postMeetingSummary: `### Post-Meeting Summary

**Topic Discussed:** Strata Form pre-fill settings mapping

---

##### Decisions & Action Items
* **Decision:** Saved photo must be previewed and removable.
* **Action Item:** Connect profile photo upload to autofill buttons.
* **Action Item:** Verify occupation field rendering.`,
  },
];

interface AutoBriefingsProps {
  darkMode: boolean;
  onBackToHome: () => void;
}

export const AutoBriefings: React.FC<AutoBriefingsProps> = ({ onBackToHome }) => {
  const [meetings, setMeetings] = useState<LocalMeeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>('m1');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [activePage, setActivePage] = useState<'pre' | 'post'>('pre');

  const [currentMonth, setCurrentMonth] = useState<number>(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear());

  const [topicInput, setTopicInput] = useState('');
  const [postInfoInput, setPostInfoInput] = useState('');

  const [isEditingPre, setIsEditingPre] = useState(false);
  const [preEditText, setPreEditText] = useState('');
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [postEditText, setPostEditText] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('10:00');

  const [loadingPre, setLoadingPre] = useState(false);
  const [loadingPost, setLoadingPost] = useState(false);

  useEffect(() => {
    const savedMeetings = localStorage.getItem('antigravity_briefing_meetings_v6');
    if (savedMeetings) {
      try {
        const parsed = JSON.parse(savedMeetings);
        setMeetings(parsed);
        if (parsed.length > 0) {
          setSelectedMeetingId(parsed[0].id);
          const active = parsed[0];
          setTopicInput(active.topic || '');
          setPostInfoInput(active.postMeetingInfo || '');
        }
      } catch {
        setMeetings(DEFAULT_MEETINGS);
      }
    } else {
      setMeetings(DEFAULT_MEETINGS);
      localStorage.setItem('antigravity_briefing_meetings_v6', JSON.stringify(DEFAULT_MEETINGS));
    }
  }, []);

  const saveMeetings = (updated: LocalMeeting[]) => {
    setMeetings(updated);
    localStorage.setItem('antigravity_briefing_meetings_v6', JSON.stringify(updated));
  };

  const handleAddMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newMeeting: LocalMeeting = {
      id: 'm-' + Math.random().toString(36).substr(2, 9),
      title: newTitle,
      time: newTime,
      date: selectedDate,
    };

    const updated = [...meetings, newMeeting];
    saveMeetings(updated);
    setSelectedMeetingId(newMeeting.id);
    setTopicInput('');
    setPostInfoInput('');
    setNewTitle('');
    setShowAddForm(false);
  };

  const handleDeleteMeeting = (id: string) => {
    const updated = meetings.filter((m) => m.id !== id);
    saveMeetings(updated);
    if (selectedMeetingId === id && updated.length > 0) {
      setSelectedMeetingId(updated[0].id);
      setTopicInput(updated[0].topic || '');
      setPostInfoInput(updated[0].postMeetingInfo || '');
    }
  };

  const handleSelectMeeting = (id: string) => {
    setSelectedMeetingId(id);
    const matched = meetings.find((m) => m.id === id);
    if (matched) {
      setTopicInput(matched.topic || '');
      setPostInfoInput(matched.postMeetingInfo || '');
    }
    setIsEditingPre(false);
    setIsEditingPost(false);
  };

  const handleGeneratePreBrief = () => {
    if (!topicInput.trim()) return;
    setLoadingPre(true);

    setTimeout(() => {
      const active = meetings.find((m) => m.id === selectedMeetingId);
      if (!active) {
        setLoadingPre(false);
        return;
      }

      const summary = `### Pre-Meeting Summary (15 Min Brief)

**Submitted Topic:** ${topicInput}

---

##### Context & Relationship History
* **Focus Area:** Discussing "${topicInput}" ahead of session kickoff.
* **Profile Context:** Connected with local profile autofill parameters.

---

##### Key Discussion Points
1. Outline implementation steps for "${topicInput}".
2. Review persistence and edge-case constraints.`;

      const updated = meetings.map((m) =>
        m.id === selectedMeetingId ? { ...m, topic: topicInput, preMeetingSummary: summary } : m
      );

      saveMeetings(updated);
      setLoadingPre(false);
    }, 600);
  };

  const handleGeneratePostBrief = () => {
    if (!postInfoInput.trim()) return;
    setLoadingPost(true);

    setTimeout(() => {
      const active = meetings.find((m) => m.id === selectedMeetingId);
      if (!active) {
        setLoadingPost(false);
        return;
      }

      const summary = `### Post-Meeting Summary

**Topic Discussed:** ${active.topic || 'General sync'}

---

##### Decisions & Action Items
* **Discussion Points:** ${postInfoInput}
* **Action Item:** Review documented requirements.
* **Action Item:** Confirm delivery timeline and owners.`;

      const updated = meetings.map((m) =>
        m.id === selectedMeetingId ? { ...m, postMeetingInfo: postInfoInput, postMeetingSummary: summary } : m
      );

      saveMeetings(updated);
      setLoadingPost(false);
    }, 600);
  };

  const handleSavePreText = () => {
    const updated = meetings.map((m) =>
      m.id === selectedMeetingId ? { ...m, preMeetingSummary: preEditText } : m
    );
    saveMeetings(updated);
    setIsEditingPre(false);
  };

  const handleSavePostText = () => {
    const updated = meetings.map((m) =>
      m.id === selectedMeetingId ? { ...m, postMeetingSummary: postEditText } : m
    );
    saveMeetings(updated);
    setIsEditingPost(false);
  };

  const getDaysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (month: number, year: number) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentMonth, currentYear);
  const firstDay = getFirstDayOfMonth(currentMonth, currentYear);

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const formatSelectedDate = (day: number) => {
    const mm = String(currentMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${currentYear}-${mm}-${dd}`;
  };

  const activeMeeting = meetings.find((m) => m.id === selectedMeetingId);

  const monthsList = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const currentDayMeetings = meetings.filter((m) => m.date === selectedDate);

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-[#101112] text-[#E8E5DE] overflow-hidden h-full w-full select-none">
      {/* Left Calendar & Pipeline Column */}
      <div className="w-full md:w-[272px] bg-[#151618] border-b md:border-b-0 md:border-r border-[#2B2E31] p-4 flex flex-col justify-between shrink-0 overflow-y-auto">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#2B2E31]">
            <div className="w-7 h-7 border border-[#C5A46D] bg-[#101112] text-[#C5A46D] flex items-center justify-center">
              <CalendarIcon className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-semibold tracking-[0.14em] text-[#E8E5DE] uppercase">Meetings</span>
          </div>

          {/* Mini Calendar */}
          <div className="bg-[#1C1E20] border border-[#2B2E31] p-3 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#E8E5DE]">
              <span>
                {monthsList[currentMonth]} {currentYear}
              </span>
              <div className="flex gap-1">
                <button onClick={prevMonth} className="p-1 text-[#A3A3A3] hover:text-[#C5A46D] cursor-pointer">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button onClick={nextMonth} className="p-1 text-[#A3A3A3] hover:text-[#C5A46D] cursor-pointer">
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-[9px] font-mono text-[#6E7175] text-center uppercase">
              <div>Su</div>
              <div>Mo</div>
              <div>Tu</div>
              <div>We</div>
              <div>Th</div>
              <div>Fr</div>
              <div>Sa</div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-[11px] font-mono text-center">
              {Array.from({ length: firstDay }).map((_, idx) => (
                <div key={`empty-${idx}`} />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = formatSelectedDate(dayNum);
                const isSelected = selectedDate === dateStr;
                const hasMeeting = meetings.some((m) => m.date === dateStr);

                return (
                  <button
                    key={`day-${dayNum}`}
                    onClick={() => setSelectedDate(dateStr)}
                    className={`h-6 transition-colors relative flex items-center justify-center cursor-pointer ${
                      isSelected
                        ? 'bg-[#C5A46D] text-[#101112] font-semibold'
                        : 'text-[#A3A3A3] hover:text-[#E8E5DE] hover:bg-[#101112]'
                    }`}
                  >
                    <span>{dayNum}</span>
                    {hasMeeting && !isSelected && (
                      <span className="w-1 h-1 bg-[#C5A46D] absolute bottom-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pipeline */}
          <div className="border-t border-[#2B2E31] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">
                {new Date(selectedDate).toLocaleDateString(undefined, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
              <button
                onClick={() => setShowAddForm(true)}
                className="p-1 border border-[#2B2E31] hover:border-[#C5A46D] text-[#C5A46D] transition-colors cursor-pointer"
                title="Add Meeting"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-[240px] overflow-y-auto">
              {currentDayMeetings.length === 0 ? (
                <div className="text-center py-4 text-[#6E7175] text-xs border border-dashed border-[#2B2E31]">
                  No meetings scheduled.
                </div>
              ) : (
                currentDayMeetings.map((meeting) => {
                  const isSelected = meeting.id === selectedMeetingId;
                  return (
                    <div
                      key={meeting.id}
                      onClick={() => handleSelectMeeting(meeting.id)}
                      className={`p-3 border transition-colors cursor-pointer text-left ${
                        isSelected
                          ? 'bg-[#1C1E20] border-[#C5A46D]'
                          : 'bg-[#101112] border-[#2B2E31] hover:border-[#3A3E42]'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs font-medium text-[#E8E5DE] leading-snug truncate">{meeting.title}</h4>
                          <span className="text-[10px] font-mono text-[#C5A46D] block mt-1">{meeting.time}</span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteMeeting(meeting.id);
                          }}
                          className="p-1 text-[#6E7175] hover:text-[#E8E5DE] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="text-[10px] font-mono text-[#6E7175] text-center pt-4 border-t border-[#2B2E31] uppercase tracking-wider">
          Strata Briefings
        </div>
      </div>

      {/* Main Briefings Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-14 border-b border-[#2B2E31] px-6 flex items-center justify-between shrink-0 bg-[#101112]">
          <div className="flex border border-[#2B2E31] bg-[#151618]">
            <button
              onClick={() => setActivePage('pre')}
              className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activePage === 'pre'
                  ? 'bg-[#C5A46D] text-[#101112] font-semibold'
                  : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
              }`}
            >
              Pre-Meeting
            </button>
            <button
              onClick={() => setActivePage('post')}
              className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer border-l border-[#2B2E31] ${
                activePage === 'post'
                  ? 'bg-[#C5A46D] text-[#101112] font-semibold'
                  : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
              }`}
            >
              Post-Meeting
            </button>
          </div>

          <button
            onClick={onBackToHome}
            className="px-3.5 py-1.5 border border-[#2B2E31] hover:border-[#C5A46D] text-xs font-medium text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Back to Notes
          </button>
        </div>

        <div className="flex-1 p-6 overflow-y-auto bg-[#101112]">
          {activeMeeting ? (
            <div className="max-w-3xl mx-auto w-full bg-[#1C1E20] border border-[#2B2E31] p-6 space-y-6">
              <div className="border-b border-[#2B2E31] pb-4 flex flex-col items-start gap-1">
                <span className="text-[10px] border border-[#C5A46D]/40 bg-[#C5A46D]/10 px-2 py-0.5 text-[#C5A46D] font-mono uppercase tracking-wider">
                  {activePage === 'pre' ? 'Pre-Meeting Workspace' : 'Post-Meeting Workspace'}
                </span>
                <h2 className="text-base font-semibold text-[#E8E5DE] mt-1">{activeMeeting.title}</h2>
                <p className="text-xs font-mono text-[#A3A3A3]">
                  {activeMeeting.date} · {activeMeeting.time}
                </p>
              </div>

              {activePage === 'pre' && (
                <div className="space-y-6">
                  <div className="space-y-2.5">
                    <div>
                      <h4 className="text-xs font-semibold text-[#E8E5DE] uppercase tracking-wider">Meeting Topic</h4>
                      <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                        Enter topic to generate a structured pre-meeting context brief.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter topic..."
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        className="flex-1 px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs text-[#E8E5DE] outline-none placeholder:text-[#6E7175]"
                      />
                      <button
                        onClick={handleGeneratePreBrief}
                        disabled={loadingPre || !topicInput.trim()}
                        className="px-4 py-2 bg-[#C5A46D] hover:bg-[#D4B684] disabled:opacity-40 text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                      >
                        {loadingPre ? 'Generating...' : 'Generate Brief'}
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#101112] border border-[#2B2E31] p-5 min-h-[220px]">
                    {isEditingPre ? (
                      <div className="space-y-3 flex flex-col">
                        <textarea
                          value={preEditText}
                          onChange={(e) => setPreEditText(e.target.value)}
                          className="w-full p-3.5 bg-[#151618] border border-[#2B2E31] focus:border-[#C5A46D] text-xs text-[#E8E5DE] outline-none font-mono resize-none h-[180px]"
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setIsEditingPre(false)}
                            className="px-3 py-1.5 border border-[#2B2E31] text-[#A3A3A3] text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSavePreText}
                            className="px-4 py-1.5 bg-[#C5A46D] text-[#101112] text-xs font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : activeMeeting.preMeetingSummary ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center border-b border-[#2B2E31] pb-2">
                          <span className="text-[10px] text-[#C5A46D] font-semibold uppercase tracking-wider">
                            Pre-Meeting Brief
                          </span>
                          <button
                            onClick={() => {
                              setPreEditText(activeMeeting.preMeetingSummary || '');
                              setIsEditingPre(true);
                            }}
                            className="text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-xs text-[#E8E5DE] leading-relaxed whitespace-pre-wrap select-text">
                          {activeMeeting.preMeetingSummary}
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center text-[#6E7175] text-xs py-12">
                        <Sparkles className="w-6 h-6 text-[#C5A46D]/50 mb-2" />
                        Enter a topic above to generate the pre-meeting brief.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activePage === 'post' && (
                <div className="space-y-6">
                  <div className="space-y-2.5">
                    <div>
                      <h4 className="text-xs font-semibold text-[#E8E5DE] uppercase tracking-wider">
                        Minutes & Decisions
                      </h4>
                      <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                        Log decisions or action items to synthesize a post-meeting summary.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter decisions or notes..."
                        value={postInfoInput}
                        onChange={(e) => setPostInfoInput(e.target.value)}
                        className="flex-1 px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs text-[#E8E5DE] outline-none placeholder:text-[#6E7175]"
                      />
                      <button
                        onClick={handleGeneratePostBrief}
                        disabled={loadingPost || !postInfoInput.trim()}
                        className="px-4 py-2 bg-[#C5A46D] hover:bg-[#D4B684] disabled:opacity-40 text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                      >
                        {loadingPost ? 'Generating...' : 'Generate Summary'}
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#101112] border border-[#2B2E31] p-5 min-h-[220px]">
                    {isEditingPost ? (
                      <div className="space-y-3 flex flex-col">
                        <textarea
                          value={postEditText}
                          onChange={(e) => setPostEditText(e.target.value)}
                          className="w-full p-3.5 bg-[#151618] border border-[#2B2E31] focus:border-[#C5A46D] text-xs text-[#E8E5DE] outline-none font-mono resize-none h-[180px]"
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setIsEditingPost(false)}
                            className="px-3 py-1.5 border border-[#2B2E31] text-[#A3A3A3] text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSavePostText}
                            className="px-4 py-1.5 bg-[#C5A46D] text-[#101112] text-xs font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : activeMeeting.postMeetingSummary ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center border-b border-[#2B2E31] pb-2">
                          <span className="text-[10px] text-[#C5A46D] font-semibold uppercase tracking-wider">
                            Post-Meeting Summary
                          </span>
                          <button
                            onClick={() => {
                              setPostEditText(activeMeeting.postMeetingSummary || '');
                              setIsEditingPost(true);
                            }}
                            className="text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-xs text-[#E8E5DE] leading-relaxed whitespace-pre-wrap select-text">
                          {activeMeeting.postMeetingSummary}
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center text-[#6E7175] text-xs py-12">
                        <CalendarIcon className="w-6 h-6 text-[#C5A46D]/50 mb-2" />
                        Enter decisions above to generate the post-meeting summary.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-md mx-auto bg-[#1C1E20] border border-[#2B2E31] p-8 text-center text-[#A3A3A3] text-xs">
              Select a meeting from the schedule on the left or create a new one.
            </div>
          )}
        </div>
      </div>

      {/* Add Meeting Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-[#101112]/80 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddMeeting} className="w-full max-w-md bg-[#1C1E20] border border-[#3A3E42] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2E31]">
              <h4 className="text-xs font-semibold text-[#E8E5DE] uppercase tracking-wider">New Meeting</h4>
              <button type="button" onClick={() => setShowAddForm(false)} className="text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3.5 text-xs">
              <div className="space-y-1.5">
                <label className="text-[#A3A3A3] uppercase text-[10px] font-semibold tracking-wider">Title</label>
                <input
                  type="text"
                  required
                  placeholder="Project sync meeting"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-[#E8E5DE] outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#A3A3A3] uppercase text-[10px] font-semibold tracking-wider">Time (HH:MM)</label>
                <input
                  type="time"
                  required
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-[#E8E5DE] outline-none font-mono"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t border-[#2B2E31]">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 border border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Add Meeting
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
