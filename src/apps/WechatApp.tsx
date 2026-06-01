import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Moon, Signal, Wifi, Battery, ChevronLeft, ChevronRight, User, MoreHorizontal, Plus, Heart, Send, MessageSquare, Phone, Disc, RefreshCcw, Layout, UserPlus, Users, Tag, Search, Camera, Snowflake, Edit2, CreditCard, X, Globe, Folder, Copy, Trash2, LayoutGrid, CornerUpLeft, ChevronsUpDown, Check, MapPin, ArrowRightLeft, Gift } from 'lucide-react';
import { CurrentTime, ToggleSwitch, useCurrentTime } from '../components';
import { AppDB } from '../db';

const ChatSettingsScreen = ({ onBack, friend, onSetRemark, onSetWallpaper, onClearChat }: { onBack: () => void, friend: any, onSetRemark?: (remark: string) => void, onSetWallpaper?: (wp: string) => void, onClearChat?: () => void, key?: React.Key }) => {
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [remarkInput, setRemarkInput] = useState(friend.wechat_remark || '');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  const confirmDeleteChat = () => {
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    setShowDeleteConfirm(true);
  };


  const [showWallpaperModal, setShowWallpaperModal] = useState(false);
  const [wallpaperType, setWallpaperType] = useState<'url' | 'local'>('url');
  const [wallpaperUrl, setWallpaperUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [disableTimePerceive, setDisableTimePerceive] = useState(false);
  const [aiTimezone, setAiTimezone] = useState('跟随用户');
  const [onlineReplyCount, setOnlineReplyCount] = useState(0);
  
  const [contextLimit, setContextLimit] = useState(50);
  const [autoSummary, setAutoSummary] = useState(false);
  const [autoSummaryLimit, setAutoSummaryLimit] = useState(50);
  const [memoryInjectLimit, setMemoryInjectLimit] = useState(30);
  const [customMemoryLimit, setCustomMemoryLimit] = useState('30');
  const [totalMessages, setTotalMessages] = useState(0);
  const [totalTokens, setTotalTokens] = useState(0);
  const [summarizedCount, setSummarizedCount] = useState(0);

  const currentTime = useCurrentTime();

  const estimateTokenCount = (text: string) => {
    if (!text) return 0;
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    const punctuation = (text.match(/[，。！？、；：""''（）《》【】…—]/g) || []).length;
    return Math.ceil(chineseChars * 1.5 + englishWords + punctuation * 0.5);
  };

  useEffect(() => {
    if (friend?.id) {
      AppDB.appSettings.get(`chat_settings_${friend.id}`).then(record => {
        if (record && record.value) {
          setDisableTimePerceive(!!record.value.disableTimeAwareness);
          if (record.value.aiTimezone) {
            setAiTimezone(record.value.aiTimezone);
          }
          if (record.value.contextLimit !== undefined) setContextLimit(record.value.contextLimit);
          if (record.value.autoSummary !== undefined) setAutoSummary(record.value.autoSummary);
          if (record.value.autoSummaryLimit !== undefined) setAutoSummaryLimit(record.value.autoSummaryLimit);
          if (record.value.memoryInjectLimit !== undefined) {
            setMemoryInjectLimit(record.value.memoryInjectLimit);
            if (![15, 30, 50].includes(record.value.memoryInjectLimit)) {
               setCustomMemoryLimit(String(record.value.memoryInjectLimit));
            }
          }
        }
      });
      AppDB.appSettings.get(`online_reply_count_${friend.id}`).then(record => {
        if (record && record.value !== undefined) {
          setOnlineReplyCount(record.value);
        }
      });
    }
  }, [friend?.id]);

  useEffect(() => {
    const calculateStats = async () => {
      if (!friend?.id) return;
      const contactIdStr = String(friend.id);
      
      const messagesStr = await AppDB.messages.where('contactId').equals(contactIdStr).sortBy('fullTimestamp');
      const messagesNum = typeof friend.id === 'number' ? await AppDB.messages.where('contactId').equals(friend.id).sortBy('fullTimestamp') : [];
      
      const allMessages = [...messagesStr, ...messagesNum];
      const uniqueMessages = allMessages.reduce((acc: any[], msg) => {
          if (!acc.find(m => m.fullTimestamp === msg.fullTimestamp)) {
              acc.push(msg);
          }
          return acc;
      }, []).sort((a: any, b: any) => a.fullTimestamp - b.fullTimestamp);

      setTotalMessages(uniqueMessages.length);

      let tokens = 3000;
      if (friend.persona) tokens += estimateTokenCount(JSON.stringify(friend.persona));
      
      const myPersonaRec = await AppDB.appSettings.get('my_persona');
      if (myPersonaRec && myPersonaRec.value) tokens += estimateTokenCount(JSON.stringify(myPersonaRec.value));

      const memories = await AppDB.memories.where('contactId').equals(contactIdStr).toArray();
      if (memories.length > 0) {
          tokens += estimateTokenCount(memories.map(m => m.summary).join('\n'));
      }

      const recentMessages = uniqueMessages.slice(-contextLimit);
      recentMessages.forEach((msg: any) => {
          if (msg.text) tokens += estimateTokenCount(msg.text);
      });

      setTotalTokens(tokens);
    };
    calculateStats();
  }, [friend?.id, contextLimit]);

const updateSetting = async (key: string, value: any) => {
    if (friend?.id) {
      const fullKey = `chat_settings_${friend.id}`;
      let record = await AppDB.appSettings.get(fullKey) || { key: fullKey, value: {} };
      record.value[key] = value;
      await AppDB.appSettings.put(record);
    }
  };

  const handleToggleTimeAwareness = async (val: boolean) => {
    setDisableTimePerceive(val);
    await updateSetting('disableTimeAwareness', val);
  };

  const handleSetTimezone = async (val: string) => {
    setAiTimezone(val);
    await updateSetting('aiTimezone', val);
  };

  const handleSetContextLimit = async (val: string) => {
    const num = parseInt(val) || 0;
    setContextLimit(num);
    await updateSetting('contextLimit', num);
  };

  const handleToggleAutoSummary = async (val: boolean) => {
    setAutoSummary(val);
    await updateSetting('autoSummary', val);
  };

  const handleSetAutoSummaryLimit = async (val: string) => {
    const num = parseInt(val) || 0;
    setAutoSummaryLimit(num);
    await updateSetting('autoSummaryLimit', num);
  };

  const handleSetMemoryInjectLimit = async (num: number, isCustom = false) => {
    if (!isCustom) {
       setMemoryInjectLimit(num);
       setCustomMemoryLimit('');
       await updateSetting('memoryInjectLimit', num);
    } else {
       setCustomMemoryLimit(String(num));
       setMemoryInjectLimit(num);
       await updateSetting('memoryInjectLimit', num);
    }
  };

  const handleSetOnlineReplyCount = async (val: string) => {
    let num = parseInt(val) || 0;
    if (num < 0) num = 0;
    if (num > 99) num = 99;
    setOnlineReplyCount(num);
    if (friend?.id) {
       await AppDB.appSettings.put({ 
           key: `online_reply_count_${friend.id}`, 
           value: num 
       });
    }
    if (navigator.vibrate) navigator.vibrate(50);
  };

  const getFormattedTimezoneTime = (tz: string) => {
    if (tz === '跟随用户') return '';
    try {
      const date = new Date(currentTime.toLocaleString('en-US', { timeZone: tz }));
      const y = date.getFullYear();
      const m = date.getMonth() + 1;
      const d = date.getDate();
      const wds = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      const wd = wds[date.getDay()];
      const h = date.getHours().toString().padStart(2, '0');
      const min = date.getMinutes().toString().padStart(2, '0');
      
      return `${y}年${m}月${d}日 ${wd} ${h}:${min}`;
    } catch (e) {
      return '';
    }
  };

  const handleApplyWallpaper = () => {
    if (wallpaperType === 'url') {
      if (onSetWallpaper) onSetWallpaper(wallpaperUrl);
      setShowWallpaperModal(false);
    }
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (onSetWallpaper) onSetWallpaper(result);
        setShowWallpaperModal(false);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  return (
    <>
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 bg-[#f3f3f3] z-[90] flex flex-col pt-4"
    >
      {/* Status Bar */}
      <div className="flex justify-between items-center px-7 text-[13px] font-medium text-gray-800 shrink-0 bg-white pb-2">
        <div className="flex items-center">
          <CurrentTime />
        </div>
        <div className="flex items-center">
           100%
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center px-4 py-3 shrink-0 bg-white border-b border-gray-100">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-800 active:bg-gray-100 rounded-full transition-colors z-10">
          <ChevronLeft size={24} strokeWidth={2} />
        </button>
        <span className="text-[17px] font-medium text-gray-800 flex-1 text-center -ml-6">
          聊天设置
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto w-full flex flex-col p-3 gap-2">
        <div 
          onClick={() => {
            setRemarkInput(friend.wechat_remark || '');
            setShowRemarkModal(true);
          }}
          className="bg-white border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex items-center justify-between px-4 min-h-[60px] active:bg-gray-50 cursor-pointer rounded-[12px]"
        >
          <span className="text-[16px] text-[#333333]">备注</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[15px] text-[#999999]">{friend.wechat_remark || '未设置'}</span>
            <ChevronRight size={18} className="text-[#cccccc]" />
          </div>
        </div>

        <div 
          onClick={() => setShowWallpaperModal(true)}
          className="bg-white border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex items-center justify-between px-4 min-h-[60px] active:bg-gray-50 cursor-pointer rounded-[12px]"
        >
          <span className="text-[16px] text-[#333333]">聊天背景</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[15px] text-[#999999]">更换</span>
            <ChevronRight size={18} className="text-[#cccccc]" />
          </div>
        </div>

        <div className="bg-white border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col rounded-[12px] mt-2">
          <span className="text-[15px] text-[#999999] mb-5 font-medium">AI 时间感知</span>
          
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[16px] text-[#333333] font-medium">停用时间感知</span>
              <ToggleSwitch checked={disableTimePerceive} onChange={handleToggleTimeAwareness} />
            </div>
            <p className="text-[14px] text-[#999999] leading-relaxed tracking-wide">
              开启后 AI 不再感知时间流逝，仅续接上文对话。消息时间戳、定时消息等不受影响。
            </p>
          </div>

          <div className="h-px bg-gray-100 my-6" />

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className={`text-[16px] font-medium ${disableTimePerceive ? 'text-[#cccccc]' : 'text-[#333333]'}`}>AI 所在时区</span>
              <div className="relative">
                <select 
                  value={aiTimezone}
                  onChange={(e) => handleSetTimezone(e.target.value)}
                  disabled={disableTimePerceive}
                  className={`appearance-none border rounded-[8px] px-3 py-1.5 pr-8 text-[15px] outline-none min-w-[120px] transition-colors ${disableTimePerceive ? 'bg-[#f5f5f5] border-[#eeeeee] text-[#cccccc]' : 'bg-white border-gray-200 text-[#333333]'}`}
                >
                  <option value="跟随用户">跟随用户</option>
                  <option value="Asia/Shanghai">中国 (UTC+8)</option>
                  <option value="America/New_York">美东 (UTC-5)</option>
                  <option value="Europe/London">伦敦 (UTC+0)</option>
                  <option value="Asia/Tokyo">日本 (UTC+9)</option>
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <ChevronsUpDown size={14} className={disableTimePerceive ? 'text-[#cccccc]' : 'text-[#333333]'} />
                </div>
              </div>
            </div>
            {!disableTimePerceive && (
              <p className="text-[14px] text-[#999999] leading-relaxed tracking-wide">
                设置后 AI 感知所选时区的当地时间，模拟异地生活
                {aiTimezone !== '跟随用户' && (
                  <span className="block text-[#007AFF] mt-1">当前该时区时间: {getFormattedTimezoneTime(aiTimezone)}</span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="bg-white border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col rounded-[12px] mt-2">
          <span className="text-[15px] text-[#999999] mb-4 font-medium">线上模式设置</span>
          
          <div className="flex items-center justify-between">
            <span className="text-[16px] text-[#333333]">回复消息条数</span>
            <div className="flex items-center gap-2">
              <span className="text-[15px] text-[#666666]">至少</span>
              <input 
                 type="number" 
                 value={onlineReplyCount} 
                 onChange={(e) => handleSetOnlineReplyCount(e.target.value)} 
                 className="border border-gray-200 rounded-[8px] px-2 py-1.5 w-[60px] text-center text-[15px] text-[#333333] outline-none" 
              />
              <span className="text-[15px] text-[#666666]">条</span>
            </div>
          </div>
          
          <p className="text-[14px] text-[#999999] mt-3 pb-3 border-b border-gray-100">
            设置 0 表示不限制，AI 自行决定条数
          </p>
        </div>

        <div className="bg-white border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col rounded-[12px] mt-2 mb-4">
          <span className="text-[15px] text-[#999999] mb-5 font-medium">AI 记忆设置</span>
          
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-[16px] text-[#333333]">上下文记忆条数</span>
              <input 
                 type="number" 
                 value={contextLimit} 
                 onChange={(e) => handleSetContextLimit(e.target.value)} 
                 className="border border-gray-200 rounded-[8px] px-3 py-1.5 w-[80px] text-center text-[15px] text-[#333333] outline-none" 
              />
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-[16px] text-[#333333]">自动总结</span>
              <ToggleSwitch checked={autoSummary} onChange={handleToggleAutoSummary} />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[16px] text-[#333333]">自动总结触发条数</span>
              <input 
                 type="number" 
                 value={autoSummaryLimit} 
                 onChange={(e) => handleSetAutoSummaryLimit(e.target.value)} 
                 className="border border-gray-200 rounded-[8px] px-3 py-1.5 w-[80px] text-center text-[15px] text-[#333333] outline-none" 
              />
            </div>

            <p className="text-[14px] text-[#999999] mt-2">
               已总结 {summarizedCount} 条 / 共 {totalMessages} 条，待总结 {Math.max(0, totalMessages - summarizedCount)} 条
            </p>

            <div className="flex items-center gap-3">
               <button className="flex-1 py-2.5 bg-[#f3f3f3] text-[#333333] rounded-[8px] text-[15px] font-medium active:bg-[#e8e8e8] border border-gray-200/50">总结下一批</button>
               <button className="flex-1 py-2.5 bg-[#f3f3f3] text-[#333333] rounded-[8px] text-[15px] font-medium active:bg-[#e8e8e8] border border-gray-200/50">全部总结</button>
            </div>

            <div className="flex flex-col gap-2 mt-2">
               <span className="text-[16px] text-[#333333]">记忆注入数量</span>
               <div className="flex items-center gap-2">
                 {[15, 30, 50].map(num => (
                   <button 
                     key={num}
                     onClick={() => handleSetMemoryInjectLimit(num)}
                     className={`flex-1 py-2.5 rounded-[6px] border ${memoryInjectLimit === num && !customMemoryLimit ? 'border-[#333333] bg-[#f8f8f8] text-[#007AFF]' : 'border-gray-200 bg-white text-[#007AFF]'} text-[15px]`}
                   >
                     {num}
                   </button>
                 ))}
                 <input 
                   type="number" 
                   value={customMemoryLimit}
                   onChange={(e) => {
                      setCustomMemoryLimit(e.target.value);
                      handleSetMemoryInjectLimit(parseInt(e.target.value) || 0, true);
                   }}
                   className={`flex-1 min-w-0 py-2.5 rounded-[6px] border ${customMemoryLimit ? 'border-[#333333] bg-[#f8f8f8] text-[#333333]' : 'border-gray-200 bg-white text-[#333333]'} text-[15px] text-center outline-none`} 
                 />
               </div>
            </div>

            <div className="flex items-center justify-between text-[14px] text-[#999999] mt-2">
               <span>当前消息总数: {totalMessages}</span>
               <span>当前消耗 Token: ~{totalTokens}</span>
            </div>
          </div>
        </div>

        <div 
          id="delete-chat-item"
          onClick={confirmDeleteChat}
          className="bg-white border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex items-center justify-between px-4 min-h-[60px] active:bg-red-50 cursor-pointer rounded-[12px] mt-4 mb-8 settings-item settings-item-danger"
        >
          <span className="text-[16px] text-[#ee0a24] font-medium leading-none">清空聊天记录与心声</span>
          <ChevronRight size={18} className="text-[#ee0a24]" />
        </div>
      </div>
    </motion.div>
    
    <AnimatePresence>
      {showDeleteConfirm && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDeleteConfirm(false)}
            className="fixed inset-0 bg-black/40 z-[100]"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            className="fixed top-1/2 left-1/2 w-[80%] bg-white rounded-[12px] z-[110] flex flex-col overflow-hidden"
          >
            <div className="p-6 pb-5 text-center">
              <div className="text-[17px] font-medium text-gray-900 mb-2">清空聊天记录</div>
              <div className="text-[15px] text-gray-500">确认清空所有聊天记录与心声？此操作不可恢复。</div>
            </div>
            
            <div className="flex border-t border-gray-100">
              <button 
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3.5 text-[16px] font-medium text-gray-900 active:bg-gray-50 transition-colors border-r border-gray-100"
              >
                取消
              </button>
              <button 
                onClick={() => {
                  if (onClearChat) onClearChat();
                  setShowDeleteConfirm(false);
                }}
                className="flex-1 py-3.5 text-[16px] font-medium text-[#ee0a24] active:bg-red-50 transition-colors"
              >
                清空
              </button>
            </div>
          </motion.div>
        </>
      )}

      {showRemarkModal && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowRemarkModal(false)}
            className="fixed inset-0 bg-black/40 z-[100]"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            className="fixed top-1/2 left-1/2 w-[80%] bg-white rounded-[12px] z-[110] flex flex-col overflow-hidden"
          >
            <div className="p-5 pb-4">
              <div className="text-[17px] font-medium text-gray-900 mb-4">修改备注名</div>
              <input 
                type="text" 
                value={remarkInput}
                onChange={e => setRemarkInput(e.target.value)}
                placeholder="请输入备注名"
                className="w-full h-10 px-0 border-b border-[#07C160] text-[16px] focus:outline-none focus:border-[#07C160] transition-colors"
                autoFocus
              />
            </div>
            
            <div className="flex border-t border-gray-100">
              <button 
                onClick={() => setShowRemarkModal(false)}
                className="flex-1 py-3 text-[16px] font-medium text-gray-900 active:bg-gray-50 transition-colors border-r border-gray-100"
              >
                取消
              </button>
              <button 
                onClick={() => {
                  if (onSetRemark) onSetRemark(remarkInput);
                  setShowRemarkModal(false);
                }}
                className="flex-1 py-3 text-[16px] font-medium text-[#576B95] active:bg-gray-50 transition-colors"
              >
                确定
              </button>
            </div>
          </motion.div>
        </>
      )}

      {showWallpaperModal && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowWallpaperModal(false)}
            className="fixed inset-0 bg-black/40 z-[100]"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            className="fixed top-1/2 left-1/2 w-[84%] bg-white rounded-[20px] z-[110] flex flex-col p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <span className="text-[17px] font-medium text-gray-800">更换壁纸</span>
              <button onClick={() => setShowWallpaperModal(false)} className="text-gray-400 active:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="flex gap-4 mb-5">
              <button 
                onClick={() => setWallpaperType('url')}
                className={`flex-1 flex flex-col items-center justify-center py-5 rounded-[12px] border-2 transition-colors ${wallpaperType === 'url' ? 'border-[#07C160]' : 'border-gray-200'}`}
              >
                <Globe size={28} className={wallpaperType === 'url' ? 'text-[#07C160]' : 'text-gray-400'} strokeWidth={1.5} />
                <span className={`text-[14px] font-medium mt-2 leading-tight ${wallpaperType === 'url' ? 'text-[#07C160]' : 'text-gray-500'}`}>网络<br/>URL</span>
              </button>
              <button 
                onClick={() => setWallpaperType('local')}
                className={`flex-1 flex flex-col items-center justify-center py-5 rounded-[12px] border-2 transition-colors ${wallpaperType === 'local' ? 'border-[#07C160]' : 'border-gray-200'}`}
              >
                <Folder size={28} className={wallpaperType === 'local' ? 'text-[#07C160]' : 'text-gray-400'} strokeWidth={1.5} />
                <span className={`text-[14px] font-medium mt-2 leading-tight ${wallpaperType === 'local' ? 'text-[#07C160]' : 'text-gray-500'}`}>本地<br/>文件</span>
              </button>
            </div>

            <div className="min-h-[80px]">
              {wallpaperType === 'url' ? (
                <>
                  <input 
                    type="text" 
                    value={wallpaperUrl}
                    onChange={e => setWallpaperUrl(e.target.value)}
                    placeholder="输入图片URL地址"
                    className="w-full h-11 px-3 border border-gray-200 rounded-[8px] text-[15px] focus:outline-none focus:border-gray-400 transition-colors mb-2"
                  />
                  <div className="text-[12px] text-gray-400">支持 jpg, png, gif, webp 格式</div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center pt-2">
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={fileInputRef}
                    onChange={handleLocalFileChange}
                    className="hidden"
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-white border border-gray-300 text-gray-700 px-6 py-2.5 rounded-[8px] text-[15px] font-medium active:bg-[#f2f2f2] transition-colors shadow-sm"
                  >
                    选择图片文件
                  </button>
                </div>
              )}
            </div>

            <div className="flex gap-4 mt-6">
              <button 
                onClick={() => setShowWallpaperModal(false)}
                className="flex-1 py-3 bg-[#f2f2f2] text-gray-800 rounded-[8px] text-[15px] font-medium active:bg-[#e5e5e5] transition-colors"
              >
                取消
              </button>
              <button 
                onClick={handleApplyWallpaper}
                disabled={wallpaperType === 'local' || !wallpaperUrl.trim()}
                className={`flex-1 py-3 text-white rounded-[8px] text-[15px] font-medium transition-colors ${wallpaperType === 'local' || !wallpaperUrl.trim() ? 'bg-gray-300' : 'bg-[#333333] active:bg-black'}`}
              >
                应用壁纸
              </button>
            </div>

            <div className="mt-5 text-center">
              <button 
                onClick={() => {
                  if (onSetWallpaper) onSetWallpaper('');
                  setShowWallpaperModal(false);
                }}
                className="text-[13px] text-gray-500 active:text-gray-700"
              >
                恢复默认壁纸
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
    </>
  );
};

const ChatScreen = ({ friend, myAvatar, messages, onSendMessage, onBack, onSetRemark, onDeleteMessages, onEditMessage, walletBalance, setWalletBalance, bankCards, setBankCards, onClearChat, onTriggerAI }: { friend: any, myAvatar?: string, messages: any[], onSendMessage: (msg: string, msgType?: string, recalledContent?: string) => void, onBack: () => void, onSetRemark?: (remark: string) => void, onDeleteMessages?: (messageIds: number[]) => void, onEditMessage?: (msgId: number, text: string) => void, walletBalance: number, setWalletBalance: (v: number) => void, bankCards: any[], setBankCards: (cards: any[]) => void, onClearChat?: () => void, onTriggerAI?: () => void }) => {
  const [inputText, setInputText] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [actionMenuMsg, setActionMenuMsg] = useState<any | null>(null);
  const [editingMsg, setEditingMsg] = useState<any | null>(null);
  const [editingText, setEditingText] = useState('');
  const [recalledContentToShow, setRecalledContentToShow] = useState<string | null>(null);
  const [isMultiSelecting, setIsMultiSelecting] = useState(false);
  const [selectedMsgIds, setSelectedMsgIds] = useState<number[]>([]);
  const [showPluginPanel, setShowPluginPanel] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showRedPacketModal, setShowRedPacketModal] = useState(false);
  const [moneyAmount, setMoneyAmount] = useState('');
  const [moneyTitle, setMoneyTitle] = useState('');
  const [quotedMessage, setQuotedMessage] = useState<any | null>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [offlineStartTime, setOfflineStartTime] = useState<number | null>(() => {
    const saved = localStorage.getItem(`wechat_offline_${friend.id}`);
    return saved ? parseInt(saved) : null;
  });
  const [offlineDuration, setOfflineDuration] = useState<number>(0);
  const [isOfflineExpanded, setIsOfflineExpanded] = useState(true);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (offlineStartTime) {
      setOfflineDuration(Date.now() - offlineStartTime);
      interval = setInterval(() => {
        setOfflineDuration(Date.now() - offlineStartTime);
      }, 60000); // update every minute
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [offlineStartTime]);

  const formatDuration = (ms: number) => {
    const totalMinutes = Math.floor(ms / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}小时${minutes}分钟`;
    return `${minutes}分钟`;
  };

  const startLongPress = (msg: any) => {
    longPressTimerRef.current = setTimeout(() => {
      setActionMenuMsg(msg);
    }, 500);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const [chatWallpaper, setChatWallpaper] = useState<string | null>(() => {
    return localStorage.getItem(`wechat_wallpaper_${friend.id}`);
  });

  const handleSetWallpaper = (wp: string) => {
    setChatWallpaper(wp);
    if (wp) {
      localStorage.setItem(`wechat_wallpaper_${friend.id}`, wp);
    } else {
      localStorage.removeItem(`wechat_wallpaper_${friend.id}`);
    }
  };

  const displayFriendName = friend.wechat_remark || friend.name;

  return (
    <>
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 bg-[#ededed] z-[80] flex flex-col pt-4"
      style={chatWallpaper ? { backgroundImage: `url(${chatWallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
    >
      {/* Status Bar */}
      <div className="flex justify-between items-center px-7 text-[13px] font-medium text-gray-800 shrink-0 bg-[#ededed] pb-2">
        <div className="flex items-center">
          <CurrentTime /> <Moon size={11} className="ml-1 opacity-80" fill="currentColor" strokeWidth={1} />
        </div>
        <div className="flex items-center gap-1.5 opacity-60">
          <Signal size={14} strokeWidth={2.5} />
          <Wifi size={14} strokeWidth={2.5} />
          <Battery size={16} strokeWidth={2} />
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0 bg-[#ededed]">
        {isMultiSelecting ? (
          <button onClick={() => {
            setIsMultiSelecting(false);
            setSelectedMsgIds([]);
          }} className="p-2 -ml-2 text-[16px] font-medium text-gray-800 active:bg-gray-200 rounded-[8px] transition-colors z-10">
            取消
          </button>
        ) : (
          <button onClick={onBack} className="p-2 -ml-2 text-gray-800 active:bg-gray-200 rounded-full transition-colors z-10">
            <ChevronLeft size={24} strokeWidth={2} />
          </button>
        )}
        <span className="text-[17px] font-medium text-gray-800 absolute left-1/2 -translate-x-1/2">
          {isMultiSelecting ? '选择消息' : displayFriendName}
        </span>
        {isMultiSelecting ? (
          <div className="w-[40px]"></div>
        ) : (
          <button onClick={() => setShowSettings(true)} className="p-2 -mr-2 text-gray-800 active:bg-gray-200 rounded-full transition-colors z-10">
            <MoreHorizontal size={24} strokeWidth={2} />
          </button>
        )}
      </div>

      {offlineStartTime && (
        <div className="w-full shrink-0 relative z-30">
          <AnimatePresence mode="wait">
          {isOfflineExpanded ? (
            <motion.div 
              key="expanded"
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="absolute top-2 left-1/2 -translate-x-1/2 w-[92%] bg-white/95 backdrop-blur-md rounded-[20px] shadow-[0_4px_24px_rgba(0,0,0,0.08)] border border-gray-100 p-5 flex flex-col items-center gap-1 cursor-pointer"
              onClick={() => setIsOfflineExpanded(false)}
            >
              <div className="flex justify-between items-center w-full px-2 mt-1">
                  <div className="flex flex-col items-center">
                     <div className="w-[52px] h-[52px] bg-gray-200 rounded-[14px] flex items-center justify-center overflow-hidden shrink-0">
                         {friend.avatar ? <img src={friend.avatar} alt="avatar" className="w-full h-full object-cover" /> : <User size={24} className="text-gray-400" />}
                     </div>
                     <span className="text-[13px] text-gray-700 mt-2 font-medium">{displayFriendName}</span>
                  </div>
                  
                  <div className="flex items-center gap-3 flex-1 justify-center px-4 -mt-6">
                     <div className="h-[2px] flex-1 bg-gray-200 border-t-[2.5px] border-dashed border-gray-300 bg-clip-text"></div>
                     <span className="text-[12px] bg-[#f5f5f5] text-gray-600 px-3 py-[3px] rounded-full font-medium shadow-sm border border-gray-100">见面中</span>
                     <div className="h-[2px] flex-1 bg-gray-200 border-t-[2.5px] border-dashed border-gray-300 bg-clip-text"></div>
                  </div>

                  <div className="flex flex-col items-center">
                     <div className="w-[52px] h-[52px] bg-gray-200 rounded-[14px] flex items-center justify-center overflow-hidden shrink-0">
                         {myAvatar ? <img src={myAvatar} alt="my avatar" className="w-full h-full object-cover" /> : <User size={24} className="text-gray-400" />}
                     </div>
                     <span className="text-[13px] text-gray-700 mt-2 font-medium">我</span>
                  </div>
              </div>

              <div className="mt-4 flex items-center gap-1.5 text-[15px] font-medium text-gray-900 tracking-wide">
                 <MapPin size={16} className="text-red-500 fill-red-100" strokeWidth={2.5}/>
                 <span>{friend.region ? `${friend.region} -> 附近` : '未知 -> 附近'}</span>
              </div>

              <div className="mt-[2px] flex items-center gap-1.5 text-[14px] text-gray-400 mb-2">
                  <span>⏱️</span>
                  <span>已见面 {formatDuration(offlineDuration)}</span>
              </div>

              <button 
                 onClick={(e) => {
                     e.stopPropagation();
                     setOfflineStartTime(null);
                     localStorage.removeItem(`wechat_offline_${friend.id}`);
                 }}
                 className="mt-3 w-full bg-[#f2f2f2] text-gray-700 py-3 rounded-[12px] text-[16px] font-medium active:bg-gray-200 transition-colors"
              >
                 结束线下见面
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="collapsed"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full bg-[#f8f8f8] flex items-center justify-center cursor-pointer overflow-hidden border-b border-gray-200"
              onClick={() => setIsOfflineExpanded(true)}
            >
              <div className="py-[10px] flex items-center gap-1.5 text-[13px] text-[#555] font-medium tracking-wide">
                 <MapPin size={15} className="text-[#e25d5d] fill-[#ffe5e5]" strokeWidth={2}/>
                 <span>{friend.region ? `${friend.region} -> 附近` : '未知 -> 附近'}</span>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto px-4 py-2 flex flex-col gap-4 no-scrollbar">
        {messages.length === 0 && (
          <div className="text-center mt-2">
             <span className="text-[12px] text-gray-400"><CurrentTime /></span>
          </div>
        )}
        {messages.map((msg, idx) => {
          if (msg.msgType === 'narrator') {
            return (
              <div 
                 key={idx} 
                 className="flex justify-center my-2 select-none gap-2"
                 onClick={() => {
                   if (isMultiSelecting) {
                     if (selectedMsgIds.includes(msg.id)) {
                       setSelectedMsgIds(selectedMsgIds.filter((id: number) => id !== msg.id));
                     } else {
                       setSelectedMsgIds([...selectedMsgIds, msg.id]);
                     }
                   }
                 }}
              >
                 {isMultiSelecting && (
                   <div className="shrink-0 flex items-center justify-center pl-1 pr-0 py-1">
                     <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selectedMsgIds.includes(msg.id) ? 'bg-[#07C160] border-[#07C160]' : 'border-gray-300 bg-transparent'}`}>
                       {selectedMsgIds.includes(msg.id) && <Check size={14} className="text-white" strokeWidth={3} />}
                     </div>
                   </div>
                 )}
                 <span 
                   className={`text-[13px] text-gray-500 bg-black/10 px-3 py-1.5 rounded-[6px] max-w-[80%] text-center break-words ${isMultiSelecting ? '' : 'cursor-pointer active:brightness-95'}`}
                   onClick={() => {
                     if (!isMultiSelecting && msg.recalledContent) {
                       setRecalledContentToShow(msg.recalledContent);
                     }
                   }}
                   onPointerDown={() => { if (!isMultiSelecting) startLongPress(msg); }}
                   onPointerUp={() => { if (!isMultiSelecting) cancelLongPress(); }}
                   onPointerLeave={() => { if (!isMultiSelecting) cancelLongPress(); }}
                   onPointerCancel={() => { if (!isMultiSelecting) cancelLongPress(); }}
                   onContextMenu={(e) => { e.preventDefault(); if (!isMultiSelecting) cancelLongPress(); }}
                 >
                   {msg.text}
                 </span>
              </div>
            );
          }
          return (
          <div 
             key={idx} 
             className="flex items-center gap-2"
             onClick={() => {
               if (isMultiSelecting) {
                 if (selectedMsgIds.includes(msg.id)) {
                   setSelectedMsgIds(selectedMsgIds.filter((id: number) => id !== msg.id));
                 } else {
                   setSelectedMsgIds([...selectedMsgIds, msg.id]);
                 }
               }
             }}
          >
            {isMultiSelecting && (
              <div className="shrink-0 flex items-center justify-center pl-1 pr-0 py-2">
                <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selectedMsgIds.includes(msg.id) ? 'bg-[#07C160] border-[#07C160]' : 'border-gray-300 bg-transparent'}`}>
                  {selectedMsgIds.includes(msg.id) && <Check size={14} className="text-white" strokeWidth={3} />}
                </div>
              </div>
            )}
            <div className={`flex items-start gap-3 flex-1 ${msg.isMe ? 'flex-row-reverse' : ''}`}>
              <div className="w-10 h-10 bg-gray-200 rounded-[6px] flex items-center justify-center overflow-hidden shrink-0 mt-0.5">
                 {msg.isMe ? (
                   friend.my_bound_avatar ? <img src={friend.my_bound_avatar} alt="" className="w-full h-full object-cover" /> : <User size={20} className="text-gray-400" />
                 ) : (
                   friend.avatar ? <img src={friend.avatar} alt="" className="w-full h-full object-cover" /> : <User size={20} className="text-gray-400" />
                 )}
              </div>
              {(() => {
                const isRedPacket = msg.text.startsWith('[红包] ');
                const isTransfer = msg.text.startsWith('[转账] ');
                
                if (isRedPacket) {
                  const title = msg.text.slice(5) || '大吉大利，万事如意';
                  return (
                    <div 
                      className={`w-[240px] rounded-[10px] overflow-hidden select-none bg-[#f9a23c] flex flex-col ${isMultiSelecting ? '' : 'cursor-pointer active:brightness-95'}`}
                      onPointerDown={() => { if (!isMultiSelecting) startLongPress(msg); }}
                      onPointerUp={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onPointerLeave={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onPointerCancel={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onContextMenu={(e) => { e.preventDefault(); if (!isMultiSelecting) cancelLongPress(); }}
                    >
                      <div className="px-4 py-4 flex items-center gap-3">
                         <div className="w-[34px] h-[42px] bg-[#f35543] rounded-[4px] relative shrink-0 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
                           <div className="absolute top-0 w-[150%] h-[40%] left-[-25%] bg-[#ec4e3d] rounded-b-[50%] shadow-[0_1px_1px_rgba(0,0,0,0.1)] z-0"></div>
                           <div className="absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[15px] h-[15px] bg-[#f5cf74] rounded-full z-10 flex items-center justify-center font-bold text-[#e34433] text-[9px] shadow-[0_1px_2px_rgba(0,0,0,0.2)]">¥</div>
                         </div>
                         <div className="text-white text-[16px] truncate">{title}</div>
                      </div>
                      <div className="px-4 pb-1.5">
                        <div className="border-t border-white/20 pt-[3px] text-[11px] text-white/80">
                          微信红包
                        </div>
                      </div>
                    </div>
                  );
                }
                
                if (isTransfer) {
                  const match = msg.text.match(/^\[转账\] (.+)元\n(.*)$/);
                  const amount = match ? match[1] : '';
                  const title = match ? match[2] : '';
                  return (
                    <div 
                      className={`w-[240px] rounded-[10px] overflow-hidden select-none bg-[#f9a23c] flex flex-col ${isMultiSelecting ? '' : 'cursor-pointer active:brightness-95'}`}
                      onPointerDown={() => { if (!isMultiSelecting) startLongPress(msg); }}
                      onPointerUp={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onPointerLeave={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onPointerCancel={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onContextMenu={(e) => { e.preventDefault(); if (!isMultiSelecting) cancelLongPress(); }}
                    >
                      <div className="px-4 py-4 flex items-center gap-4">
                         <div className="w-[38px] h-[38px] border-[1.5px] border-white rounded-full flex items-center justify-center shrink-0">
                           <ArrowRightLeft className="text-white" size={20} strokeWidth={1.5} />
                         </div>
                         <div className="text-white flex flex-col justify-center">
                           <span className="text-[17px]">¥{amount}</span>
                           {title && title !== '转账' && <span className="text-[13px] opacity-90 mt-0.5">{title}</span>}
                         </div>
                      </div>
                      <div className="px-4 pb-1.5">
                        <div className="border-t border-white/20 pt-[3px] text-[11px] text-white/80">
                          微信转账
                        </div>
                      </div>
                    </div>
                  );
                }

                let quoteInfo = null;
                let mainText = msg.text;
                const quoteMatch = msg.text.match(/^「(.*?)」\n- - - - - - - - - - - - - - -\n([\s\S]*)$/);
                if (quoteMatch) {
                  quoteInfo = quoteMatch[1];
                  mainText = quoteMatch[2];
                }

                return (
                  <div className={`max-w-[70%] flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}>
                    <div 
                      className={`px-4 py-2.5 w-fit rounded-[10px] text-[15px] ${msg.isMe ? 'bg-[#95EC69] text-black' : 'bg-white text-gray-800'} break-words select-none ${isMultiSelecting ? '' : 'cursor-pointer active:brightness-95'}`}
                      onPointerDown={() => { if (!isMultiSelecting) startLongPress(msg); }}
                      onPointerUp={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onPointerLeave={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onPointerCancel={() => { if (!isMultiSelecting) cancelLongPress(); }}
                      onContextMenu={(e) => { e.preventDefault(); if (!isMultiSelecting) cancelLongPress(); }}
                    >
                      <span className="whitespace-pre-wrap">{mainText}</span>
                    </div>
                    {quoteInfo && (
                      <div className="text-[12px] bg-black/5 text-[#888888] mt-1 px-2.5 py-1.5 rounded-[6px] text-left break-words w-fit max-w-full line-clamp-2 cursor-pointer">
                        {quoteInfo}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )})}
      </div>

      {/* Input Area / Multi-Select Bottom Bar */}
      {isMultiSelecting ? (
        <div className="bg-[#f7f7f7] border-t border-gray-200 px-3 py-3 shrink-0 pb-8 flex items-center justify-between min-h-[60px] relative">
          <button className="flex-1 flex flex-col items-center justify-center gap-1 active:bg-gray-200/50 py-2 rounded-lg text-gray-400">
             <MessageSquare size={22} className="text-gray-400" />
          </button>
          <button className="flex-1 flex flex-col items-center justify-center gap-1 active:bg-gray-200/50 py-2 rounded-lg text-gray-400">
             <Copy size={22} className="text-gray-400" />
          </button>
          <button 
             onClick={() => {
               if (selectedMsgIds.length > 0 && onDeleteMessages) {
                 onDeleteMessages(selectedMsgIds);
                 setIsMultiSelecting(false);
                 setSelectedMsgIds([]);
               }
             }}
             disabled={selectedMsgIds.length === 0}
             className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 rounded-lg ${selectedMsgIds.length > 0 ? 'text-[#333333] active:bg-gray-200/50 cursor-pointer' : 'text-gray-300 opacity-50'}`}
          >
             <Trash2 size={22} className="text-inherit" />
             <span className="text-[12px] font-medium text-inherit">删除</span>
          </button>
          <button className="flex-1 flex flex-col items-center justify-center gap-1 active:bg-gray-200/50 py-2 rounded-lg text-gray-400">
             <MapPin size={22} className="text-gray-400" />
          </button>
        </div>
      ) : (
        <div className="bg-[#f7f7f7] border-t border-gray-200 px-3 py-2 shrink-0 pb-6 flex items-end gap-3 min-h-[60px] relative">
          <AnimatePresence>
            {showPluginPanel && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={() => setShowPluginPanel(false)}
                />
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-full w-full left-0 px-3 pb-2 z-20"
                >
                  <div className="bg-white rounded-[20px] p-6 shadow-[0_2px_15px_rgba(0,0,0,0.08)] border border-gray-100">
                    <div className="grid grid-cols-4 gap-y-6">
                      <button 
                         onClick={() => {
                           if (!offlineStartTime) {
                             const now = Date.now();
                             setOfflineStartTime(now);
                             localStorage.setItem(`wechat_offline_${friend.id}`, now.toString());
                             onSendMessage('「你向对方发起了线下见面邀请」', 'narrator');
                           }
                           setShowPluginPanel(false);
                         }}
                         className="flex flex-col items-center gap-2"
                      >
                         <div className="w-14 h-14 bg-[#f4f5f7] rounded-[16px] flex items-center justify-center active:bg-gray-200 transition-colors">
                           <MapPin className="text-[#64748b]" size={26} strokeWidth={1.5} />
                         </div>
                         <span className="text-[12px] text-gray-500 font-medium">线下</span>
                      </button>
                      <button 
                         onClick={() => {
                           setShowPluginPanel(false);
                           setMoneyAmount('');
                           setMoneyTitle('');
                           setShowTransferModal(true);
                         }}
                         className="flex flex-col items-center gap-2"
                      >
                         <div className="w-14 h-14 bg-[#f4f5f7] rounded-[16px] flex items-center justify-center active:bg-gray-200 transition-colors">
                           <ArrowRightLeft className="text-[#64748b]" size={26} strokeWidth={1.5} />
                         </div>
                         <span className="text-[12px] text-gray-500 font-medium">转账</span>
                      </button>
                      <button 
                         onClick={() => {
                           setShowPluginPanel(false);
                           setMoneyAmount('');
                           setMoneyTitle('');
                           setShowRedPacketModal(true);
                         }}
                         className="flex flex-col items-center gap-2"
                      >
                         <div className="w-14 h-14 bg-[#f4f5f7] rounded-[16px] flex items-center justify-center active:bg-gray-200 transition-colors">
                           <Gift className="text-[#64748b]" size={26} strokeWidth={1.5} />
                         </div>
                         <span className="text-[12px] text-gray-500 font-medium">红包</span>
                      </button>
                      <button 
                         onClick={() => {
                           setShowPluginPanel(false);
                           document.getElementById('wechat-camera-input')?.click();
                         }}
                         className="flex flex-col items-center gap-2"
                      >
                         <div className="w-14 h-14 bg-[#f4f5f7] rounded-[16px] flex items-center justify-center active:bg-gray-200 transition-colors">
                           <Camera className="text-[#64748b]" size={26} strokeWidth={1.5} />
                         </div>
                         <span className="text-[12px] text-gray-500 font-medium">照片</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          <input 
            type="file" 
            id="wechat-camera-input" 
            accept="image/*" 
            className="hidden" 
            onChange={(e) => {
              const files = e.target.files;
              if (files && files.length > 0) {
                const file = files[0];
                const reader = new FileReader();
                reader.onload = (ev) => {
                  onSendMessage(ev.target?.result as string, 'image');
                };
                reader.readAsDataURL(file);
              }
              e.target.value = '';
            }}
          />

          <button 
            onClick={() => setShowPluginPanel(!showPluginPanel)}
            className="text-gray-500 p-1 shrink-0 mb-1"
          >
            <div className="w-[26px] h-[26px] rounded-full border-2 border-gray-500 flex items-center justify-center">
              <Plus size={16} strokeWidth={2.5} />
            </div>
          </button>
          <div className="flex-1 min-h-[40px] bg-white rounded-md flex flex-col justify-center px-3 py-1 border border-gray-200 overflow-hidden mb-1">
            {quotedMessage && (
              <div className="w-full flex items-center justify-between bg-gray-100 rounded-[4px] px-2 py-1 mb-1 mt-1">
                <span className="text-[12px] text-gray-500 truncate mr-2">
                  {quotedMessage.isMe ? '我' : (friend.wechat_remark || friend.name)}: {
                    quotedMessage.text.startsWith('[红包]') ? '[红包]' : 
                    quotedMessage.text.startsWith('[转账]') ? '[转账]' : 
                    quotedMessage.msgType === 'image' ? '[图片]' : 
                    quotedMessage.msgType === 'voice' ? '[语音]' : 
                    quotedMessage.text.length > 50 ? quotedMessage.text.substring(0, 50) + '...' : 
                    quotedMessage.text
                  }
                </span>
                <button onClick={() => setQuotedMessage(null)} className="text-gray-400 p-0.5 hover:bg-gray-200 rounded shrink-0">
                  <X size={12} strokeWidth={2} />
                </button>
              </div>
            )}
            <textarea 
              placeholder="请输入消息..."
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (inputText.trim()) {
                    let finalText = inputText.trim();
                    if (quotedMessage) {
                       const quoteName = quotedMessage.isMe ? '我' : (friend.wechat_remark || friend.name);
                       const quoteContent = quotedMessage.text.startsWith('[红包]') ? '[红包]' : 
                                            quotedMessage.text.startsWith('[转账]') ? '[转账]' : 
                                            quotedMessage.msgType === 'image' ? '[图片]' : 
                                            quotedMessage.msgType === 'voice' ? '[语音]' : 
                                            quotedMessage.text;
                       finalText = `「${quoteName}: ${quoteContent}」\n- - - - - - - - - - - - - - -\n${finalText}`;
                    }
                    onSendMessage(finalText);
                    setInputText('');
                    setQuotedMessage(null);
                  }
                }
              }}
              rows={1}
              style={{ minHeight: '24px', maxHeight: '100px' }}
              className="w-full text-[15px] bg-transparent outline-none resize-none leading-[24px]"
            />
          </div>
          <button 
            className="text-gray-500 shrink-0 mb-1 p-1 active:scale-95 transition-transform"
            onClick={() => {
              if (onTriggerAI) onTriggerAI();
            }}
          >
             <Heart size={26} strokeWidth={1.5} />
          </button>
          <button 
             onClick={() => {
               if (inputText.trim()) {
                 let finalText = inputText.trim();
                 if (quotedMessage) {
                    const quoteName = quotedMessage.isMe ? '我' : (friend.wechat_remark || friend.name);
                    const quoteContent = quotedMessage.text.startsWith('[红包]') ? '[红包]' : 
                                         quotedMessage.text.startsWith('[转账]') ? '[转账]' : 
                                         quotedMessage.msgType === 'image' ? '[图片]' : 
                                         quotedMessage.msgType === 'voice' ? '[语音]' : 
                                         quotedMessage.text;
                    finalText = `「${quoteName}: ${quoteContent}」\n- - - - - - - - - - - - - - -\n${finalText}`;
                 }
                 onSendMessage(finalText);
                 setInputText('');
                 setQuotedMessage(null);
               }
             }}
             className="text-gray-500 shrink-0 mb-1 p-1"
          >
             <Send size={24} strokeWidth={1.5} />
          </button>
        </div>
      )}
    </motion.div>
    <AnimatePresence>
      {showSettings && (
        <ChatSettingsScreen 
          key="chatSettings" 
          friend={friend} 
          onBack={() => setShowSettings(false)} 
          onSetRemark={(remark) => onSetRemark && onSetRemark(remark)}
          onSetWallpaper={handleSetWallpaper}
          onClearChat={() => {
            if (onClearChat) onClearChat();
            setShowSettings(false);
          }}
        />
      )}
    </AnimatePresence>
    <AnimatePresence>
      {actionMenuMsg && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActionMenuMsg(null)}
            className="fixed inset-0 bg-black/30 z-[100]"
          />
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
            className="fixed bottom-0 left-0 right-0 z-[110] p-3 pb-8"
          >
            <div className="bg-[#f7f7f7] rounded-[14px] overflow-hidden mb-2">
              <button onClick={() => {
                setQuotedMessage(actionMenuMsg);
                setActionMenuMsg(null);
              }} className="w-full flex items-center justify-center gap-2 py-[15px] border-b border-gray-200/60 active:bg-gray-200/50 bg-white">
                <MessageSquare size={18} className="text-[#333333]" />
                <span className="text-[16px] text-[#333333]">引用</span>
              </button>
              <button 
                onClick={() => {
                  try { navigator.clipboard.writeText(actionMenuMsg.text); } catch(e) {}
                  setActionMenuMsg(null);
                }} 
                className="w-full flex items-center justify-center gap-2 py-[15px] border-b border-gray-200/60 active:bg-gray-200/50 bg-white"
              >
                <Copy size={18} className="text-[#333333]" />
                <span className="text-[16px] text-[#333333]">复制</span>
              </button>
              {actionMenuMsg.isMe && actionMenuMsg.msgType !== 'narrator' && (Date.now() - actionMenuMsg.timestamp < 3 * 60 * 1000) && (
                <button onClick={() => {
                  if (onDeleteMessages) onDeleteMessages([actionMenuMsg.id]);
                  onSendMessage('你撤回了一条消息', 'narrator');
                  setActionMenuMsg(null);
                }} className="w-full flex items-center justify-center gap-2 py-[15px] border-b border-gray-200/60 active:bg-gray-200/50 bg-white">
                  <CornerUpLeft size={18} className="text-[#333333]" />
                  <span className="text-[16px] text-[#333333]">撤回</span>
                </button>
              )}
              {(!actionMenuMsg.msgType || actionMenuMsg.msgType === 'text' || actionMenuMsg.msgType === 'narrator' || actionMenuMsg.msgType === 'voice') && (
                <button onClick={() => {
                  setEditingMsg(actionMenuMsg);
                  let initialText = actionMenuMsg.text;
                  if (initialText.match(/^「(.*?)」\n- - - - - - - - - - - - - - -\n([\s\S]*)$/)) {
                     initialText = initialText.match(/^「(.*?)」\n- - - - - - - - - - - - - - -\n([\s\S]*)$/)[2];
                  }
                  setEditingText(initialText);
                  setActionMenuMsg(null);
                }} className="w-full flex items-center justify-center gap-2 py-[15px] border-b border-gray-200/60 active:bg-gray-200/50 bg-white">
                  <Edit2 size={18} className="text-[#333333]" />
                  <span className="text-[16px] text-[#333333]">编辑</span>
                </button>
              )}
              <button onClick={() => {
                if (onDeleteMessages) onDeleteMessages([actionMenuMsg.id]);
                setActionMenuMsg(null);
              }} className="w-full flex items-center justify-center gap-2 py-[15px] border-b border-gray-200/60 active:bg-gray-200/50 bg-white">
                <Trash2 size={18} className="text-[#333333]" />
                <span className="text-[16px] text-[#333333]">删除</span>
              </button>
              <button onClick={() => {
                setIsMultiSelecting(true);
                setSelectedMsgIds([actionMenuMsg.id]);
                setActionMenuMsg(null);
              }} className="w-full flex items-center justify-center gap-2 py-[15px] active:bg-gray-200/50 bg-white">
                <LayoutGrid size={18} className="text-[#333333]" />
                <span className="text-[16px] text-[#333333]">多选</span>
              </button>
            </div>
            <button 
              onClick={() => setActionMenuMsg(null)}
              className="w-full py-[15px] bg-white rounded-[14px] text-[16px] font-medium text-[#4B79B5] active:bg-gray-100"
            >
              取消
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {showTransferModal && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTransferModal(false)}
            className="fixed inset-0 bg-black/40 z-[100]"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            className="fixed top-1/2 left-1/2 w-[80%] bg-white rounded-[12px] z-[110] flex flex-col overflow-hidden"
          >
            <div className="p-5 pb-4">
              <div className="text-[17px] font-medium text-gray-900 mb-4">转账</div>
              <input 
                type="number" 
                value={moneyAmount}
                onChange={e => setMoneyAmount(e.target.value)}
                placeholder="请输入转账金额"
                className="w-full h-10 px-0 border-b border-[#07C160] text-[16px] focus:outline-none focus:border-[#07C160] transition-colors mb-4"
                autoFocus
              />
              <input 
                type="text" 
                value={moneyTitle}
                onChange={e => setMoneyTitle(e.target.value)}
                placeholder="添加转账说明（选填）"
                className="w-full h-10 px-0 border-b border-[#07C160] text-[16px] focus:outline-none focus:border-[#07C160] transition-colors"
              />
            </div>
            
            <div className="flex border-t border-gray-100">
              <button 
                onClick={() => setShowTransferModal(false)}
                className="flex-1 py-3 text-[16px] font-medium text-gray-900 active:bg-gray-50 transition-colors border-r border-gray-100"
              >
                取消
              </button>
              <button 
                onClick={() => {
                  const amountNum = parseFloat(moneyAmount);
                  if (!amountNum || amountNum <= 0) {
                    alert('请输入有效金额');
                    return;
                  }
                  const bankBalance = bankCards.reduce((sum, card) => sum + card.balance, 0);
                  const totalBalance = walletBalance + bankBalance;
                  
                  if (totalBalance < amountNum) {
                    const shortage = (amountNum - totalBalance).toFixed(2);
                    alert(
                      `余额不足\n` +
                      `当前总余额: ¥${totalBalance.toFixed(2)}\n` +
                      `需要金额: ¥${amountNum.toFixed(2)}\n` +
                      `还差: ¥${shortage}`
                    );
                    return;
                  }
                  
                  if (walletBalance >= amountNum) {
                    setWalletBalance(walletBalance - amountNum);
                  } else {
                    let remaining = amountNum - walletBalance;
                    setWalletBalance(0);
                    const newBankCards = [...bankCards];
                    for (let i = 0; i < newBankCards.length && remaining > 0; i++) {
                      if (newBankCards[i].balance > 0) {
                        const deduct = Math.min(newBankCards[i].balance, remaining);
                        newBankCards[i].balance -= deduct;
                        remaining -= deduct;
                      }
                    }
                    setBankCards(newBankCards);
                  }

                  onSendMessage(`[转账] ${moneyAmount}元\n${moneyTitle ? moneyTitle : '转账'}`);
                  setShowTransferModal(false);
                }}
                className="flex-1 py-3 text-[16px] font-medium text-[#576B95] active:bg-gray-50 transition-colors"
              >
                确定
              </button>
            </div>
          </motion.div>
        </>
      )}

      {editingMsg && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[120]"
            onClick={() => setEditingMsg(null)}
          />
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-0 left-0 right-0 bg-[#f7f7f7] rounded-t-[16px] z-[130] pb-8 flex flex-col max-h-[80vh]"
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <button className="text-[16px]" onClick={() => setEditingMsg(null)}>取消</button>
              <span className="font-medium">编辑消息</span>
              <button 
                className={`text-[16px] ${editingText.trim() ? 'text-[#07C160]' : 'text-gray-400'}`}
                onClick={() => {
                  if (editingText.trim() && onEditMessage) {
                    let finalNewText = editingText.trim();
                    const quoteMatch = editingMsg.text.match(/^「(.*?)」\n- - - - - - - - - - - - - - -\n([\s\S]*)$/);
                    if (quoteMatch) {
                      finalNewText = `「${quoteMatch[1]}」\n- - - - - - - - - - - - - - -\n${finalNewText}`;
                    }
                    onEditMessage(editingMsg.id, finalNewText);
                    setEditingMsg(null);
                    if (navigator.vibrate) navigator.vibrate(50);
                  }
                }}
              >确认</button>
            </div>
            <div className="p-4 flex-1 overflow-y-auto">
              <textarea 
                value={editingText}
                onChange={(e) => setEditingText(e.target.value)}
                autoFocus
                className="w-full h-32 bg-white rounded-lg p-3 text-[16px] outline-none resize-none"
                placeholder="请输入消息内容..."
              />
            </div>
          </motion.div>
        </>
      )}

      {recalledContentToShow && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[140]"
            onClick={() => setRecalledContentToShow(null)}
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] max-w-[320px] bg-white rounded-xl z-[150] overflow-hidden flex flex-col"
          >
            <div className="p-5 flex-1 overflow-y-auto max-h-[60vh]">
               <div className="text-[15px] text-gray-800 whitespace-pre-wrap break-words">{recalledContentToShow}</div>
            </div>
            <div className="border-t border-gray-100 flex">
              <button 
                onClick={() => setRecalledContentToShow(null)}
                className="flex-1 py-3 text-[16px] font-medium text-[#07C160] active:bg-gray-50 transition-colors"
              >
                确定
              </button>
            </div>
          </motion.div>
        </>
      )}

      {showRedPacketModal && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowRedPacketModal(false)}
            className="fixed inset-0 bg-black/40 z-[100]"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
            className="fixed top-1/2 left-1/2 w-[80%] bg-[#f35543] rounded-[12px] z-[110] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="p-5 pb-4">
              <div className="text-[17px] font-medium text-white mb-4">发红包</div>
              <input 
                type="number" 
                value={moneyAmount}
                onChange={e => setMoneyAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-12 px-3 bg-white/20 rounded-[8px] text-[24px] text-white placeholder:text-white/50 focus:outline-none focus:bg-white/30 transition-colors mb-4 text-center font-medium"
                autoFocus
              />
              <input 
                type="text" 
                value={moneyTitle}
                onChange={e => setMoneyTitle(e.target.value)}
                placeholder="大吉大利，万事如意"
                className="w-full h-10 px-3 bg-white/20 rounded-[8px] text-[15px] text-white placeholder:text-white/50 focus:outline-none focus:bg-white/30 transition-colors text-center"
              />
            </div>
            
            <div className="flex border-t border-white/20 mt-2">
              <button 
                onClick={() => setShowRedPacketModal(false)}
                className="flex-1 py-3 text-[16px] font-medium text-white/80 active:bg-white/10 transition-colors border-r border-white/20"
              >
                取消
              </button>
              <button 
                onClick={() => {
                  const amountNum = parseFloat(moneyAmount);
                  if (!amountNum || amountNum <= 0) {
                    alert('请输入有效金额');
                    return;
                  }
                  const bankBalance = bankCards.reduce((sum, card) => sum + card.balance, 0);
                  const totalBalance = walletBalance + bankBalance;
                  
                  if (totalBalance < amountNum) {
                    const shortage = (amountNum - totalBalance).toFixed(2);
                    alert(
                      `余额不足\n` +
                      `当前总余额: ¥${totalBalance.toFixed(2)}\n` +
                      `需要金额: ¥${amountNum.toFixed(2)}\n` +
                      `还差: ¥${shortage}`
                    );
                    return;
                  }
                  
                  if (walletBalance >= amountNum) {
                    setWalletBalance(walletBalance - amountNum);
                  } else {
                    let remaining = amountNum - walletBalance;
                    setWalletBalance(0);
                    const newBankCards = [...bankCards];
                    for (let i = 0; i < newBankCards.length && remaining > 0; i++) {
                      if (newBankCards[i].balance > 0) {
                        const deduct = Math.min(newBankCards[i].balance, remaining);
                        newBankCards[i].balance -= deduct;
                        remaining -= deduct;
                      }
                    }
                    setBankCards(newBankCards);
                  }

                  onSendMessage(`[红包] ${moneyTitle || '大吉大利，万事如意'}`);
                  setShowRedPacketModal(false);
                }}
                className="flex-1 py-3 text-[16px] font-medium text-white active:bg-white/10 transition-colors font-bold"
              >
                塞钱进红包
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
    </>
  );
};

const FriendProfileScreen = ({ friend, onBack, onSendMessage }: { friend: any; onBack: () => void; onSendMessage?: () => void }) => {
  return (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 bg-[#f7f7f7] z-[70] flex flex-col pt-4"
    >
      {/* Status Bar */}
      <div className="flex justify-between items-center px-7 text-[13px] font-medium text-gray-800 shrink-0 bg-[#ededed] pb-2">
        <div className="flex items-center">
          <CurrentTime /> <Moon size={11} className="ml-1 opacity-80" fill="currentColor" strokeWidth={1} />
        </div>
        <div className="flex items-center gap-1.5 opacity-60">
          <Signal size={14} strokeWidth={2.5} />
          <Wifi size={14} strokeWidth={2.5} />
          <Battery size={16} strokeWidth={2} />
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0 bg-[#ededed] border-b border-gray-200/50">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-800 active:bg-gray-100 rounded-full transition-colors z-10">
          <ChevronLeft size={24} strokeWidth={2} />
        </button>
        <span className="text-[17px] font-medium text-gray-800 absolute left-1/2 -translate-x-1/2">
          详细资料
        </span>
        <button className="p-2 -mr-2 text-gray-800 active:bg-gray-100 rounded-full transition-colors z-10">
          <MoreHorizontal size={24} strokeWidth={2} className="text-[#576b95]" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-8 pt-4 px-4 flex flex-col gap-4">
        {/* Top Card */}
        <div className="bg-white rounded-xl p-5 shadow-sm flex items-start gap-4 border border-gray-100">
          <div className="w-[68px] h-[68px] rounded-[10px] bg-gray-100 flex items-center justify-center overflow-hidden shrink-0 border border-gray-200">
            {friend.avatar ? (
              <img src={friend.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <User size={32} className="text-gray-400" />
            )}
          </div>
          <div className="flex flex-col justify-center py-1">
            <span className="text-[20px] font-medium text-gray-800 mb-1">
              {friend.wechat_remark ? `${friend.wechat_remark}（${friend.name}）` : friend.name}
            </span>
            <span className="text-[13px] text-gray-500">微信号：{friend.wechat_id || '未设置'}</span>
            <span className="text-[13px] text-gray-500 mt-0.5">地区：{friend.region || '未设置'}</span>
          </div>
        </div>

        {/* Moments Card */}
        <div className="bg-white rounded-xl px-5 py-4 shadow-sm flex items-center justify-between border border-gray-100 active:bg-gray-50 cursor-pointer">
          <div className="flex items-center gap-3">
            <Disc size={20} className="text-gray-700" />
            <span className="text-[15px] text-gray-800">朋友圈</span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </div>

        {/* Actions Cards */}
        <div className="flex gap-3 mt-1">
          <button 
            onClick={onSendMessage}
            className="flex-1 bg-white border border-gray-100 rounded-xl py-4 flex items-center justify-center gap-2 active:bg-gray-50 shadow-sm transition-colors text-[#576B95]"
          >
            <MessageSquare size={20} className="text-[#576B95]" />
            <span className="text-[15px] font-medium">发消息</span>
          </button>
          <button className="flex-1 bg-white border border-gray-100 rounded-xl py-4 flex items-center justify-center gap-2 active:bg-gray-50 shadow-sm transition-colors text-[#576B95]">
            <Phone size={20} className="text-[#576B95]" />
            <span className="text-[15px] font-medium">音视频通话</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const WechatScreen = ({ 
  onBack,
  requests,
  friends,
  chats,
  personas,
  myProfile,
  onSendMessage,
  onAcceptRequest,
  onAddFriend,
  onOpenMyProfile,
  onSetRemark,
  onDeleteMessages,
  onEditMessage,
  onClearChat,
  onTriggerAI
}: { 
  onBack: () => void;
  requests: any[];
  friends: any[];
  chats: Record<string, any[]>;
  personas: any[];
  myProfile?: any;
  onSendMessage: (friendId: string, text: string, isMe: boolean, msgType?: string, recalledContent?: string) => void;
  onAcceptRequest: (id: string) => void;
  onAddFriend: (persona: any) => void;
  onOpenMyProfile?: () => void;
  onSetRemark?: (friendId: string, remark: string) => void;
  onDeleteMessages?: (friendId: string, messageIds: number[]) => void;
  onEditMessage?: (friendId: string, msgId: number, newText: string) => void;
  onClearChat?: (friendId: string) => void;
  onTriggerAI?: (friendId: string) => void;
  key?: React.Key;
}) => {
  const [showPayScreen, setShowPayScreen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(() => {
    const saved = localStorage.getItem('wechat_wallet_balance');
    return saved ? parseFloat(saved) : 1000.00;
  });
  const [bankCards, setBankCards] = useState<any[]>(() => {
    const saved = localStorage.getItem('wechat_bank_cards');
    return saved ? JSON.parse(saved) : [];
  });

  React.useEffect(() => {
    localStorage.setItem('wechat_wallet_balance', walletBalance.toString());
  }, [walletBalance]);

  React.useEffect(() => {
    localStorage.setItem('wechat_bank_cards', JSON.stringify(bankCards));
  }, [bankCards]);

  React.useEffect(() => {
    const handleAddFakeCard = () => {
      setBankCards(prev => [...prev, { balance: 5000.00 }]);
      alert('已添加尾号 8888 模拟银行卡，余额 5000.00 元');
    };
    window.addEventListener('addFakeBankCard', handleAddFakeCard);
    return () => window.removeEventListener('addFakeBankCard', handleAddFakeCard);
  }, []);

  const [activeTab, setActiveTab] = useState<'chats' | 'contacts' | 'moments' | 'me'>('chats');
  const [showNewFriends, setShowNewFriends] = useState(false);

  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<any | null>(null);
  const [activeChatFriend, setActiveChatFriend] = useState<any | null>(null);
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [searchWechatId, setSearchWechatId] = useState('');
  const [searchResult, setSearchResult] = useState<any | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyMessage, setApplyMessage] = useState('我是...');

  // Default my avatar to the first persona's bound avatar, if any
  const myAvatar = personas.find(p => p.my_bound_avatar)?.my_bound_avatar;

  React.useEffect(() => {
    // Navigate to contacts tab explicitly if there are requests when screen loads
    if (requests.length > 0 && activeTab === 'chats') {
      setActiveTab('contacts');
    }
  }, [requests.length]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.96, y: 15 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 15 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 bg-[#fefefe] z-[60] flex flex-col pt-4"
    >
      {/* Status Bar */}
      <div className="flex justify-between items-center px-7 text-[13px] font-medium text-gray-800 shrink-0">
        <div className="flex items-center">
          <CurrentTime /> <Moon size={11} className="ml-1 opacity-80" fill="currentColor" strokeWidth={1} />
        </div>
        <div className="flex items-center gap-1.5 opacity-60">
          <Signal size={14} strokeWidth={2.5} />
          <Wifi size={14} strokeWidth={2.5} />
          <Battery size={16} strokeWidth={2} />
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0 mt-2 border-b border-gray-100 bg-[#fefefe] relative z-20">
        <button onClick={() => showNewFriends ? setShowNewFriends(false) : onBack()} className="p-2 -ml-2 text-gray-800 active:bg-gray-100 rounded-full transition-colors z-10">
          <ChevronLeft size={24} strokeWidth={2} />
        </button>
        <span className="text-[17px] font-medium text-gray-800 absolute left-1/2 -translate-x-1/2">
          {showNewFriends ? '新的朋友' : activeTab === 'chats' ? '微信' : activeTab === 'contacts' ? '通讯录' : activeTab === 'moments' ? '朋友圈' : '我'}
        </span>
        <div className="flex z-10 relative">
          {!showNewFriends && activeTab === 'moments' && (
             <button className="p-2 text-gray-800 active:bg-gray-100 rounded-full transition-colors mr-1">
               <RefreshCcw size={20} strokeWidth={2} />
             </button>
          )}
          {!showNewFriends && (
            <div className="relative">
              <button onClick={() => setShowPlusMenu(!showPlusMenu)} className="p-2 -mr-2 text-gray-800 active:bg-gray-100 rounded-[10px] transition-colors relative z-20">
                <Plus size={24} strokeWidth={2} />
              </button>
              
              <AnimatePresence>
                {showPlusMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowPlusMenu(false)}></div>
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -5 }}
                      transition={{ duration: 0.15, ease: "easeOut" }}
                      className="absolute right-0 top-[44px] w-[140px] bg-[#fdfdfd] rounded-[12px] shadow-[0_4px_24px_rgba(0,0,0,0.12)] border border-gray-100/50 py-1.5 z-50 origin-top-right backdrop-blur-md"
                    >
                      {/* Triangle pointer */}
                      <div className="absolute -top-[5px] right-[16px] w-[10px] h-[10px] bg-[#fdfdfd] border-t border-l border-gray-100/50 rotate-45"></div>
                      
                      <button className="w-full relative z-10 px-4 py-3 flex items-center gap-3 text-gray-800 active:bg-gray-100 transition-colors border-b border-gray-50/50">
                        <Layout size={20} strokeWidth={1.5} className="text-gray-800" />
                        <span className="text-[15px] font-medium">发起群聊</span>
                      </button>
                      <button onClick={() => { setShowPlusMenu(false); setShowAddFriendModal(true); setSearchWechatId(''); setShowApplyModal(false); }} className="w-full relative z-10 px-4 py-3 flex items-center gap-3 text-gray-800 active:bg-gray-100 transition-colors">
                        <UserPlus size={20} strokeWidth={1.5} className="text-gray-800" />
                        <span className="text-[15px] font-medium">添加朋友</span>
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar w-full flex flex-col p-3 pb-8 bg-[#f3f3f3]">
        {activeTab === 'chats' && (
          <div className="flex flex-col gap-2.5">
            {Object.keys(chats).length === 0 ? (
              <div className="py-20 flex items-center justify-center text-gray-400 text-[14px]">
                暂无聊天消息
              </div>
            ) : (
              Object.keys(chats).map(friendId => {
                const friend = friends.find(f => f.id === friendId);
                if (!friend) return null;
                const msgs = chats[friendId];
                const lastMsg = msgs[msgs.length - 1];
                return (
                  <div 
                    key={friendId}
                    onClick={() => setActiveChatFriend(friend)}
                    className="bg-white border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex items-center gap-3 p-3 active:bg-gray-50 cursor-pointer rounded-[16px]"
                  >
                    <div className="w-[52px] h-[52px] bg-gray-100 rounded-[12px] flex items-center justify-center overflow-hidden shrink-0">
                      {friend.avatar ? (
                        <img src={friend.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <User size={24} className="text-gray-400" />
                      )}
                    </div>
                    <div className="flex flex-col justify-center flex-1 overflow-hidden pr-1">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[17px] font-medium text-[#333333] text-ellipsis whitespace-nowrap overflow-hidden pr-2">{friend.wechat_remark || friend.name}</span>
                        <span className="text-[12px] text-gray-400 shrink-0 font-light">
                          {lastMsg ? new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                      <span className="text-[13px] text-[#999999] text-ellipsis whitespace-nowrap overflow-hidden font-light">
                        {lastMsg ? lastMsg.text : ''}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
        
        {activeTab === 'contacts' && !showNewFriends && (
          <div className="p-3 flex flex-col gap-2.5 pb-8 bg-[#f3f3f3] min-h-full">
            <div onClick={() => setShowNewFriends(true)} className="bg-white rounded-[16px] border border-gray-100 p-3.5 flex items-center gap-4 relative active:bg-gray-50 cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors">
              <div className="w-[46px] h-[46px] bg-[#FA9D3B] rounded-[12px] flex items-center justify-center">
                <UserPlus size={22} className="text-white" />
              </div>
              <span className="text-[17px] text-[#333333]">新的朋友</span>
              {requests.length > 0 && (
                <div className="absolute right-5 w-2 h-2 bg-red-500 rounded-full"></div>
              )}
            </div>
            <div className="bg-white rounded-[16px] border border-gray-100 p-3.5 flex items-center gap-4 active:bg-gray-50 cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="w-[46px] h-[46px] bg-[#07C160] rounded-[12px] flex items-center justify-center">
                <Users size={22} className="text-white" />
              </div>
              <span className="text-[17px] text-[#333333]">群聊</span>
            </div>
            <div className="bg-white rounded-[16px] border border-gray-100 p-3.5 flex items-center gap-4 active:bg-gray-50 cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="w-[46px] h-[46px] bg-[#2782D7] rounded-[12px] flex items-center justify-center">
                <Tag size={22} className="text-white" />
              </div>
              <span className="text-[17px] text-[#333333]">标签</span>
            </div>

            {/* Friends List */}
            {friends.length > 0 && (
              <div className="mt-2">
                <div className="text-[13px] text-[#999999] font-medium mb-1.5 px-2">我的好友</div>
                <div className="flex flex-col gap-2.5">
                  {friends.map(friend => (
                    <div key={friend.id} onClick={() => setSelectedFriend(friend)} className="bg-white rounded-[16px] border border-gray-100 p-3 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] active:bg-gray-50 cursor-pointer">
                      <div className="w-[48px] h-[48px] bg-gray-100 rounded-[12px] flex items-center justify-center text-gray-400 overflow-hidden">
                        {friend.avatar ? <img src={friend.avatar} alt="" className="w-full h-full object-cover" /> : <User size={24} />}
                      </div>
                      <span className="text-[17px] text-[#333333] font-medium">{friend.wechat_remark || friend.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'contacts' && showNewFriends && (
          <div className="flex-1 bg-[#fcfcfc] min-h-full">
            <div className="flex items-center px-4 py-2 bg-gray-100 border-b border-gray-200">
               <div className="flex bg-white rounded-md flex-1 items-center px-3 py-1.5 text-gray-400 text-sm justify-center">
                  <Search size={16} className="mr-1" /> 微信号/手机号
               </div>
            </div>
            
            <div className="px-4 py-1.5 text-[13px] text-gray-500 bg-gray-50">好友通知</div>

            {requests.map(req => (
              <div key={req.id} className="flex items-center justify-between p-3.5 border border-gray-100 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.02)] mx-3 mt-3 rounded-[16px]">
                <div className="flex gap-4">
                  <div className="w-[48px] h-[48px] bg-gray-100 rounded-[12px] flex items-center justify-center overflow-hidden">
                    {req.avatar ? <img src={req.avatar} alt="" className="w-full h-full object-cover" /> : <User className="text-gray-400" />}
                  </div>
                  <div className="flex flex-col justify-center">
                    <span className="text-[17px] font-medium text-[#333333]">{req.name}</span>
                    <span className="text-[13px] text-[#999999] mt-0.5">请求添加你为朋友</span>
                  </div>
                </div>
                <button onClick={() => onAcceptRequest(req.id)} className="bg-[#07C160] active:bg-[#06ae56] text-white text-[14px] font-medium px-4 py-1.5 rounded-[8px] hover:bg-[#06ae56] transition-colors">
                  接受
                </button>
              </div>
            ))}
            {requests.length === 0 && (
              <div className="text-center pt-20 text-gray-400 text-sm">暂无新朋友请求</div>
            )}
          </div>
        )}

        {activeTab === 'moments' && (
          <div className="bg-[#fcfcfc] min-h-full">
            <div className="relative h-64 border-b border-dashed border-gray-300 mx-4 mt-4 rounded-xl flex items-center justify-center bg-gray-50/50">
              <Camera size={48} className="text-gray-200" strokeWidth={1} />
              
              <div className="absolute -bottom-6 right-2 flex items-end gap-3 z-10">
                <span className="text-[15px] text-gray-800 font-medium mb-2 drop-shadow-sm bg-white/50 px-1 rounded">{myProfile?.name || '未设置昵称'}</span>
                <div className="w-16 h-16 bg-white rounded-xl border border-gray-100 shadow-sm flex items-center justify-center overflow-hidden">
                  {myProfile?.avatar ? <img src={myProfile.avatar} alt="My Avatar" className="w-full h-full object-cover" /> : myAvatar ? <img src={myAvatar} alt="My Avatar" className="w-full h-full object-cover" /> : <User size={32} className="text-gray-300" strokeWidth={1.5} />}
                </div>
              </div>
            </div>
            
            <div className="text-right px-6 mt-8 flex justify-end items-center gap-1">
              <Snowflake size={14} className="text-gray-300" />
              <span className="text-[12px] text-gray-400">{myProfile?.signature || '这里是个性签名'}</span>
            </div>
            
            <div className="flex flex-col items-center justify-center mt-20 opacity-50">
              <div className="w-12 h-12 bg-gray-100 rounded-lg mb-4 flex items-center justify-center">
                <Edit2 size={20} className="text-gray-400" />
              </div>
              <span className="text-[13px] text-gray-500">暂无朋友圈动态</span>
            </div>
          </div>
        )}

        {activeTab === 'me' && (
          <div className="p-3 flex flex-col gap-3 pb-8 bg-[#f3f3f3] min-h-full">
            {/* Profile Card */}
            <div onClick={() => onOpenMyProfile?.()} className="bg-white rounded-[16px] border border-gray-100 p-5 flex items-center justify-between active:bg-gray-50 cursor-pointer transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gray-100 rounded-[12px] flex items-center justify-center border border-gray-100 overflow-hidden">
                  {myProfile?.avatar ? <img src={myProfile.avatar} alt="My Avatar" className="w-full h-full object-cover" /> : myAvatar ? <img src={myAvatar} alt="My Avatar" className="w-full h-full object-cover" /> : <User size={32} className="text-gray-300" />}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[18px] font-medium text-[#333333]">{myProfile?.name || '未设置昵称'}</span>
                  <span className="text-[13px] text-gray-500">微信号: {myProfile?.wechat_id || '未设置'}</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-gray-400" />
            </div>

            {/* Options List */}
            <div className="bg-white rounded-[16px] border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden flex flex-col">
              <div 
                onClick={() => setShowPayScreen(true)}
                className="px-4 py-4 flex items-center justify-between border-b border-gray-100 active:bg-gray-50 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <CreditCard size={20} className="text-[#333333]" />
                  <span className="text-[16px] text-[#333333]">支付</span>
                </div>
                <ChevronRight size={16} className="text-[#cccccc]" />
              </div>
              <div className="px-4 py-4 flex items-center justify-between active:bg-gray-50 cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-[1.5px] border-[#333333] rounded flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#333333]"></div>
                  </div>
                  <span className="text-[16px] text-[#333333]">朋友圈</span>
                </div>
                <ChevronRight size={16} className="text-[#cccccc]" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tab Bar */}
      <div className="bg-[#fbfbfb] border-t border-gray-100 pb-8 pt-3 px-8 flex justify-between shrink-0 relative z-20">
        <div 
          onClick={() => setActiveTab('chats')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${activeTab === 'chats' ? 'text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 16a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z"/>
            <path d="M14 20a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z"/>
          </svg>
          <span className={`text-[10px] ${activeTab === 'chats' ? 'font-medium' : ''}`}>微信</span>
        </div>
        
        <div 
          onClick={() => setActiveTab('contacts')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition-colors relative ${activeTab === 'contacts' ? 'text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
        >
          {requests.length > 0 && <div className="absolute top-0 right-1 w-2 h-2 bg-red-500 rounded-full border border-[0.5px] border-white"></div>}
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="6" y="4" width="12" height="16" rx="1.5" />
            <line x1="6" y1="12" x2="18" y2="12" />
          </svg>
          <span className={`text-[10px] ${activeTab === 'contacts' ? 'font-medium' : ''}`}>通讯录</span>
        </div>
        
        <div 
          onClick={() => setActiveTab('moments')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${activeTab === 'moments' ? 'text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="4" y="4" width="16" height="16" rx="2.5" />
            <circle cx="12" cy="12" r="3.5" />
          </svg>
          <span className={`text-[10px] ${activeTab === 'moments' ? 'font-medium' : ''}`}>朋友圈</span>
        </div>
        
        <div 
          onClick={() => setActiveTab('me')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${activeTab === 'me' ? 'text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="7" r="4.5" />
            <path d="M5.5 21.5c0-4.5 2.5-7 6.5-7s6.5 2.5 6.5 7" strokeLinecap="round" />
          </svg>
          <span className={`text-[10px] ${activeTab === 'me' ? 'font-medium' : ''}`}>我</span>
        </div>
      </div>
      <AnimatePresence>
        {selectedFriend && (
          <FriendProfileScreen 
            friend={selectedFriend} 
            onBack={() => setSelectedFriend(null)} 
            onSendMessage={() => {
              setActiveChatFriend(selectedFriend);
              setSelectedFriend(null);
            }} 
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {activeChatFriend && (
          <ChatScreen 
            friend={activeChatFriend}
            myAvatar={myAvatar}
            messages={chats[activeChatFriend.id] || []}
            onSendMessage={(msg, msgType, recalledContent) => onSendMessage(activeChatFriend.id, msg, true, msgType, recalledContent)}
            onBack={() => setActiveChatFriend(null)}
            onSetRemark={(remark) => {
              if (onSetRemark) onSetRemark(activeChatFriend.id, remark);
              setActiveChatFriend({ ...activeChatFriend, wechat_remark: remark });
            }}
            onDeleteMessages={(messageIds) => {
              if (onDeleteMessages) onDeleteMessages(activeChatFriend.id, messageIds);
            }}
            onEditMessage={(msgId, newText) => {
              if (onEditMessage) onEditMessage(activeChatFriend.id, msgId, newText);
            }}
            walletBalance={walletBalance}
            setWalletBalance={setWalletBalance}
            bankCards={bankCards}
            setBankCards={setBankCards}
            onClearChat={() => {
              if (onClearChat) onClearChat(activeChatFriend.id);
              setActiveChatFriend(null);
            }}
            onTriggerAI={() => {
              if (onTriggerAI) onTriggerAI(activeChatFriend.id);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAddFriendModal && !showApplyModal && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddFriendModal(false)}
              className="fixed inset-0 bg-black/40 z-[90]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
              animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
              exit={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
              className="fixed top-1/2 left-1/2 w-[85%] bg-white rounded-[16px] z-[100] flex flex-col overflow-hidden"
            >
              <div className="p-6 pb-4">
                <input 
                  type="text" 
                  value={searchWechatId}
                  onChange={e => setSearchWechatId(e.target.value)}
                  placeholder="微信号"
                  className="w-full h-11 px-3 border border-gray-200 rounded-[8px] text-[15px] focus:outline-none focus:border-gray-300"
                />
              </div>
              
              {searchWechatId && (
                <div className="px-6 pb-2">
                  {(() => {
                    const found = personas.find(p => p.wechat_id === searchWechatId);
                    if (found) {
                      return (
                        <div 
                          onClick={() => {
                            setSearchResult(found);
                            setShowApplyModal(true);
                          }}
                          className="flex items-center gap-3 p-3 bg-gray-50/80 rounded-[12px] active:bg-gray-100 cursor-pointer"
                        >
                          <div className="w-[50px] h-[50px] rounded-[10px] bg-gradient-to-br from-[#8089e9] to-[#9966cc] overflow-hidden flex items-center justify-center text-white text-[24px] font-medium shrink-0 shadow-sm border border-black/5">
                            {found.avatar ? <img src={found.avatar} alt="Avatar" className="w-full h-full object-cover" /> : '1'}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[16px] font-medium text-gray-900">{found.name}</span>
                            <span className="text-[13px] text-gray-500 mt-0.5">微信号：{found.wechat_id}</span>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div className="text-center text-[14px] text-gray-400 py-4">该用户不存在</div>
                    );
                  })()}
                </div>
              )}

              <div className="px-6 py-4 border-t border-gray-100/50">
                <button 
                  onClick={() => {}}
                  className="w-full py-2.5 bg-[#8b8b8b] text-white rounded-[24px] text-[15px] font-medium active:bg-[#7b7b7b] transition-colors"
                >
                  搜索
                </button>
              </div>
            </motion.div>
          </>
        )}

        {showApplyModal && searchResult && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowApplyModal(false);
                setShowAddFriendModal(false);
              }}
              className="fixed inset-0 bg-black/40 z-[90]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
              animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
              exit={{ opacity: 0, scale: 0.95, y: -20, x: '-50%' }}
              className="fixed top-1/2 left-1/2 w-[85%] bg-white rounded-[16px] z-[100] flex flex-col"
            >
              <div className="flex items-center justify-between p-4 px-5">
                <span className="text-[17px] font-medium text-gray-900">申请添加好友</span>
                <button 
                  onClick={() => {
                    setShowApplyModal(false);
                    setShowAddFriendModal(false);
                  }}
                  className="p-1 -mr-1 text-gray-400"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="px-5">
                <div className="flex items-center gap-3 p-3 bg-gray-50/80 rounded-[12px] mb-4">
                  <div className="w-[50px] h-[50px] rounded-[10px] bg-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                    {searchResult.avatar ? <img src={searchResult.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={24} className="text-gray-400" />}
                  </div>
                  <span className="text-[16px] font-medium text-gray-900">{searchResult.name}</span>
                </div>

                <div className="mb-2">
                  <label className="block text-[14px] text-gray-600 mb-2">发送添加朋友申请</label>
                  <textarea 
                    value={applyMessage}
                    onChange={(e) => setApplyMessage(e.target.value)}
                    className="w-full h-[100px] p-3 border border-gray-200 rounded-[8px] text-[15px] resize-none focus:outline-none focus:border-gray-300"
                  />
                </div>
                
                <p className="text-[12px] text-gray-400 mb-6">你需要发送验证申请，等待对方通过</p>

                <div className="flex items-center justify-center gap-3 mb-6">
                  <button 
                    onClick={() => {
                      setShowApplyModal(false);
                      setShowAddFriendModal(false);
                    }}
                    className="w-[100px] py-2 bg-gray-100/80 text-gray-600 rounded-[8px] text-[15px] font-medium active:bg-gray-200 transition-colors"
                  >
                    取消
                  </button>
                  <button 
                    onClick={() => {
                      onAddFriend(searchResult);
                      setShowApplyModal(false);
                      setShowAddFriendModal(false);
                    }}
                    className="w-[100px] py-2 bg-[#2b2b2b] text-white rounded-[8px] text-[15px] font-medium active:bg-black transition-colors"
                  >
                    发送
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      
      <AnimatePresence>
        {showPayScreen && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 bg-[#f7f7f7] z-[120] flex flex-col pt-4"
          >
            {/* Status Bar */}
            <div className="flex justify-between items-center px-7 text-[13px] font-medium text-gray-800 shrink-0 bg-white pb-2">
              <div className="flex items-center">
                <CurrentTime /> <Moon size={11} className="ml-1 opacity-80" fill="currentColor" strokeWidth={1} />
              </div>
              <div className="flex items-center gap-1.5 opacity-60">
                <Signal size={14} strokeWidth={2.5} />
                <Wifi size={14} strokeWidth={2.5} />
                <Battery size={16} strokeWidth={2} />
              </div>
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 shrink-0 bg-white shadow-sm relative z-20">
              <button onClick={() => setShowPayScreen(false)} className="p-2 -ml-2 text-gray-800 active:bg-gray-100 rounded-full transition-colors z-10">
                <ChevronLeft size={24} strokeWidth={2} />
              </button>
              <span className="text-[17px] font-medium text-gray-800 absolute left-1/2 -translate-x-1/2">
                支付
              </span>
              <div className="w-10 flex justify-end items-center mr-1">
                <MoreHorizontal size={24} strokeWidth={2} className="text-[#333]" />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto w-full flex flex-col p-4 bg-[#f7f7f7] gap-4">
              <div className="bg-white rounded-[16px] border border-gray-100 shadow-[0_1px_8px_rgba(0,0,0,0.03)] flex flex-col overflow-hidden">
                <div className="pt-8 pb-5 flex flex-col items-center border-b border-gray-100 mx-5 relative">
                  <div className="w-[52px] h-[52px] mb-3 relative flex items-center justify-center">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="2" y="5" width="20" height="14" rx="2" stroke="#4AAB76" strokeWidth="1.5"/>
                      <circle cx="12" cy="12" r="3" stroke="#4AAB76" strokeWidth="1.5"/>
                      <path d="M5 12h2M17 12h2" stroke="#4AAB76" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <span className="text-[15px] font-medium text-gray-800 mb-1">零钱</span>
                  <span className="text-[13px] text-gray-400 mb-1">余额(元)</span>
                  <span className="text-[40px] font-medium text-gray-800 tracking-tight leading-none mb-1">
                    {walletBalance.toFixed(2)}
                  </span>
                </div>
                <div className="py-3 text-center">
                  <span className="text-[12px] text-gray-400">可用于消费、转账、发红包</span>
                </div>
              </div>

              <div 
                className="bg-white rounded-[12px] border border-gray-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-4 flex items-center justify-between active:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('showBankAlert'));
                }}
              >
                <div className="flex items-center gap-3">
                  <CreditCard size={22} className="text-gray-500" strokeWidth={1.5} />
                  <div className="flex flex-col">
                    <span className="text-[16px] text-[#333333]">银行卡</span>
                    <span className="text-[12px] text-gray-400">已绑定{bankCards.length}张</span>
                  </div>
                </div>
                <ChevronRight size={18} className="text-[#cccccc]" />
              </div>
            </div>
            
            <BankAlertModal bankCards={bankCards} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const BankAlertModal = ({ bankCards }: { bankCards: any[] }) => {
  const [show, setShow] = useState(false);
  
  React.useEffect(() => {
    const handleShow = () => setShow(true);
    window.addEventListener('showBankAlert', handleShow);
    return () => window.removeEventListener('showBankAlert', handleShow);
  }, []);
  
  if (!show) return null;
  
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[200]" onClick={() => setShow(false)} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed top-[45%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] max-w-[320px] bg-white rounded-[8px] z-[210] flex flex-col shadow-xl"
      >
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <span className="text-[17px] font-medium text-[#111]">银行卡</span>
          <button onClick={() => setShow(false)} className="text-gray-400">
            <X size={22} strokeWidth={1.5} />
          </button>
        </div>
        
        <div className="flex flex-col items-center pt-10 pb-8 px-6 max-h-[400px] overflow-y-auto">
          {bankCards.length === 0 ? (
            <>
              <div className="w-[54px] h-[36px] bg-[#fcfbfa] rounded-[4px] relative mb-5 shadow-sm border border-[#e8e8e8] overflow-hidden flex flex-col">
                <div className="w-full h-[8px] bg-[#d9d9d9] mt-1"></div>
                <div className="flex-1 px-1.5 py-1">
                  <div className="w-[80%] h-[2px] bg-[#e4eef6] rounded-full mb-1"></div>
                  <div className="w-[50%] h-[2px] bg-[#f0f0f0] rounded-full"></div>
                </div>
              </div>
              <span className="text-[16px] text-gray-500 mb-10">暂无银行卡</span>
            </>
          ) : (
            <div className="w-full flex flex-col gap-3 mb-6">
              {bankCards.map((card, idx) => (
                <div key={idx} className="w-full p-4 rounded-[8px] border border-gray-200 flex items-center justify-between">
                  <span className="text-[15px] font-medium text-gray-800">尾号 8888</span>
                  <span className="text-[14px] text-gray-400">¥{card.balance.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
          
          <button 
            className="w-[90%] py-3.5 rounded-[8px] border-[1.5px] border-dashed border-[#d5d5d5] flex items-center justify-center gap-1.5 active:bg-gray-50 transition-colors"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('addFakeBankCard'));
              setShow(false);
            }}
          >
            <Plus size={18} className="text-[#666]" strokeWidth={2} />
            <span className="text-[16px] text-[#666]">添加银行卡</span>
          </button>
        </div>
      </motion.div>
    </>
  );
}

export { WechatScreen as WechatApp };
