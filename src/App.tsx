import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatDB } from './db';
import { MyProfileApp } from './apps/MyProfileApp';
import { SettingsApp } from './apps/SettingsApp';
import { WechatApp as WechatScreen } from './apps/WechatApp';
import { HuajiApp as HuajiScreen } from './apps/HuajiApp';
import { CreatePersonaApp as CreatePersonaScreen } from './apps/CreatePersonaApp';
import { WorldbookApp as WorldbookScreen } from './apps/WorldbookApp';
import { buildFullAIContext } from './utils/aiContext';
import { BackgroundLines, IconChat, AppIcon, CurrentTime } from './components';
import {
  Camera,
  User,
  MapPin,
  Crosshair,
  PanelTop,
  Focus,
  Columns,
  Smartphone,
  Target,
  Disc,
  Snowflake,
  Signal,
  Wifi,
  Battery,
  Moon,
  ChevronLeft,
  Plus,
  Globe,
  RefreshCcw,
  Users,
  Layout,
  Tag,
  Edit2,
  ChevronRight,
  CreditCard,
  UserPlus,
  Search,
  MoreHorizontal,
  MoreVertical,
  MessageSquare,
  Phone,
  PlusCircle,
  Heart,
  Send,
  X
} from 'lucide-react';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'home' | 'settings' | 'wechat' | 'huaji' | 'create_persona' | 'my_profile' | 'worldbook'>('home');
  const [myProfile, setMyProfile] = useState<any>({});
  const [wechatRequests, setWechatRequests] = useState<any[]>([]);
  const [wechatFriends, setWechatFriends] = useState<any[]>([]);
  const [wechatChats, setWechatChats] = useState<Record<string, any[]>>({});
  const [personas, setPersonas] = useState<any[]>([{
    id: 'ws_test_1',
    name: '谢回',
    wechatName: '飞花集',
    wechatId: '1',
    wechat_id: '1',
    gender: '男',
    age: '20',
    birthday: '后天',
    identity: '测试员',
    nickname: '小回',
    personality: '温和',
    appearance: '温柔帅哥',
    relationship: '朋友',
    communication_style: '说话很温和',
    lifestyle: '正常生活',
    background: '正常教育',
    nsfw_info: '尊重对方',
    nsfw: '尊重对方',
    region: '未知',
    bio: '',
    mode: 'detailed',
    avatar: null,
    my_bound_avatar: null,
    enableMask: false
  }]);
  const [editingPersona, setEditingPersona] = useState<any | null>(null);
  const [globalToast, setGlobalToast] = useState('');

  React.useEffect(() => {
    ChatDB.messages.toArray().then(messages => {
      const chats: Record<string, any[]> = {};
      messages.forEach(msg => {
        if (!chats[msg.contactId]) {
          chats[msg.contactId] = [];
        }
        chats[msg.contactId].push({
          id: msg.id,
          text: msg.text,
          isMe: msg.isMe,
          timestamp: msg.fullTimestamp,
          msgType: msg.msgType
        });
      });
      // Sort messages within each chat by timestamp
      Object.keys(chats).forEach(contactId => {
        chats[contactId].sort((a, b) => a.timestamp - b.timestamp);
      });
      setWechatChats(chats);
    }).catch(err => console.error("Failed to load messages", err));
  }, []);

  const showGlobalToast = (msg: string) => {
    setGlobalToast(msg);
    setTimeout(() => setGlobalToast(''), 2500);
  };

  const handleTriggerAI = async (friendId: string) => {
    const friend = personas.find(p => p.id === friendId) || wechatFriends.find(f => f.id === friendId);
    if (!friend) return;
    const msgs = wechatChats[friendId] || [];
    
    // 取最近10条消息
    const recentMessages = msgs.slice(-10);
    const context = await buildFullAIContext(friend, friendId, myProfile, recentMessages);
    if (!context) return;
    
    showGlobalToast('AI 正在思考...');
    try {
      const formattedHistory = recentMessages.map(msg => `${msg.isMe ? myProfile?.name || '我' : friend.name}: ${msg.text}`).join('\n');
      const prompt = `${context.aiPersonaInfo}\n\n${context.userPersonaInfo}\n\n【最近聊天记录】\n${formattedHistory}\n\n请不要包含"对方："这种前缀，直接输出你（作为${friend.name}）的回复内容。`;
      
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();
      
      if (data.text) {
        const ts = Date.now();
        ChatDB.messages.add({
          contactId: friendId,
          fullTimestamp: ts,
          text: data.text,
          isMe: false,
          msgType: 'text'
        }).then((newId) => {
          setWechatChats(prev => {
            const currentMsgs = prev[friendId] || [];
            return { ...prev, [friendId]: [...currentMsgs, { id: newId, text: data.text, isMe: false, timestamp: ts, msgType: 'text' }] };
          });
        }).catch(err => console.error("Failed to save AI message", err));
      } else {
        showGlobalToast('AI 回复为空或失败');
      }
    } catch (err) {
      console.error(err);
      showGlobalToast('AI 接口调用失败');
    }
  };

  const handleCreatePersonaSave = (persona: any, sendReq: boolean) => {
    setPersonas(prev => {
      const existing = prev.find(p => p.id === persona.id);
      if (existing) {
        return prev.map(p => p.id === persona.id ? persona : p);
      }
      return [persona, ...prev];
    });
    if (sendReq) {
      setWechatRequests(prev => {
        const existing = prev.find(p => p.id === persona.id);
        if (existing) {
          return prev.map(p => p.id === persona.id ? persona : p);
        }
        return [persona, ...prev];
      });
      setWechatFriends(prev => {
        const existing = prev.find(p => p.id === persona.id);
        if (existing) {
          return prev.map(p => p.id === persona.id ? persona : p);
        }
        return prev;
      });
      showGlobalToast('保存成功，已发送好友申请');
    } else {
      setWechatFriends(prev => {
        const existing = prev.find(p => p.id === persona.id);
        if (existing) {
          return prev.map(p => p.id === persona.id ? persona : p);
        }
        return prev;
      });
      showGlobalToast('保存成功');
    }
    setEditingPersona(null);
    setCurrentScreen('huaji');
  };

  return (
    <div className="h-[100dvh] w-full bg-neutral-50 flex justify-center overflow-hidden">
      {/* Global Toast */}
      {globalToast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 bg-gray-800/95 backdrop-blur text-white px-5 py-3 rounded-full text-[14px] font-medium shadow-xl z-[100] transition-opacity duration-300">
          {globalToast}
        </div>
      )}

      {/* OS Container */}
      <div className="relative w-full max-w-[420px] h-full sm:h-[850px] sm:max-h-[min(850px,100vh-40px)] sm:my-auto sm:rounded-[40px] flex flex-col bg-gradient-to-b from-[#fdfcfc] via-[#FFF0F5] to-[#f8f9fa] overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.05)] sm:border sm:border-gray-200/50">
        
        <AnimatePresence>
          {currentScreen === 'settings' && (
            <SettingsApp key="settings" onBack={() => setCurrentScreen('home')} />
          )}
          {currentScreen === 'wechat' && (
            <WechatScreen 
              key="wechat" 
              onBack={() => setCurrentScreen('home')} 
              requests={wechatRequests}
              friends={wechatFriends}
              chats={wechatChats}
              personas={personas}
              myProfile={myProfile}
              onOpenMyProfile={() => setCurrentScreen('my_profile')}
              onTriggerAI={handleTriggerAI}
              onSendMessage={(friendId, text, isMe, msgType, recalledContent) => {
                const ts = Date.now();
                ChatDB.messages.add({
                  contactId: friendId,
                  fullTimestamp: ts,
                  text: text,
                  isMe: isMe,
                  msgType: msgType,
                  recalledContent: recalledContent
                }).then((newId) => {
                  setWechatChats(prev => {
                    const msgs = prev[friendId] || [];
                    return { ...prev, [friendId]: [...msgs, { id: newId, text, isMe, timestamp: ts, msgType, recalledContent }] };
                  });
                }).catch(err => console.error("Failed to save message", err));
              }}
              onAcceptRequest={(id) => {
                const req = wechatRequests.find(r => r.id === id);
                if (req) {
                  setWechatFriends([...wechatFriends, req]);
                  setWechatRequests(wechatRequests.filter(r => r.id !== id));
                  showGlobalToast('已添加为好友');
                }
              }}
              onAddFriend={(persona) => {
                if (!wechatFriends.find(f => f.id === persona.id)) {
                  setWechatFriends([persona, ...wechatFriends]);
                  showGlobalToast('已添加为好友');
                } else {
                  showGlobalToast('已是好友');
                }
              }}
              onSetRemark={(friendId, remark) => {
                setWechatFriends(prev => prev.map(f => f.id === friendId ? { ...f, wechat_remark: remark } : f));
              }}
              onDeleteMessages={(friendId, messageIds) => {
                ChatDB.messages.bulkDelete(messageIds).then(() => {
                  setWechatChats(prev => {
                    const msgs = prev[friendId] || [];
                    return { ...prev, [friendId]: msgs.filter(m => !messageIds.includes(m.id)) };
                  });
                }).catch(err => console.error("Failed to delete messages", err));
              }}
              onEditMessage={(friendId, msgId, newText) => {
                ChatDB.messages.update(msgId, { text: newText }).then(() => {
                  setWechatChats(prev => {
                    const msgs = prev[friendId] || [];
                    return { ...prev, [friendId]: msgs.map(m => m.id === msgId ? { ...m, text: newText } : m) };
                  });
                }).catch(err => console.error("Failed to edit message", err));
              }}
              onClearChat={(friendId) => {
                ChatDB.messages.where('contactId').equals(friendId).delete().then(() => {
                  ChatDB.memories.where('contactId').equals(friendId).delete().then(() => {
                    setWechatChats(prev => {
                      const newChats = { ...prev };
                      delete newChats[friendId];
                      return newChats;
                    });
                    showGlobalToast('已清空');
                  });
                }).catch(err => {
                  console.error("Failed to clear chat", err);
                  showGlobalToast('清理失败');
                });
              }}
            />
          )}
          {currentScreen === 'huaji' && (
            <HuajiScreen key="huaji" onBack={() => setCurrentScreen('home')} onCreatePersona={() => { setEditingPersona(null); setCurrentScreen('create_persona'); }} onEditPersona={(p) => { setEditingPersona(p); setCurrentScreen('create_persona'); }} personas={personas} />
          )}
          {currentScreen === 'create_persona' && (
            <CreatePersonaScreen 
              key="create_persona" 
              onBack={() => { setEditingPersona(null); setCurrentScreen('huaji'); }} 
              onSave={handleCreatePersonaSave}
              initialData={editingPersona}
              personas={personas}
            />
          )}
          {currentScreen === 'my_profile' && (
            <MyProfileApp 
              key="my_profile"
              onBack={() => setCurrentScreen('wechat')} 
              myProfile={myProfile} 
              onSave={(profile) => {
                setMyProfile(profile);
                setCurrentScreen('wechat');
              }} 
            />
          )}
          {currentScreen === 'worldbook' && (
            <WorldbookScreen key="worldbook" onBack={() => setCurrentScreen('home')} />
          )}
        </AnimatePresence>

        <BackgroundLines />

        {/* Desktop Screen Content (Type A: Fixed, No Scroll) */}
        <div className="flex-1 w-full relative z-10 flex flex-col overflow-hidden">
          
          {/* Status Bar */}
          <div className="flex justify-between items-center px-7 pt-[2vh] text-[13px] font-medium text-gray-800 flex-shrink-0">
            <div className="flex items-center">
              <CurrentTime /> <Moon size={11} className="ml-1 opacity-80" fill="currentColor" strokeWidth={1} />
            </div>
            <div className="flex items-center gap-1.5 opacity-60">
              <Signal size={14} strokeWidth={2.5} />
              <Wifi size={14} strokeWidth={2.5} />
              <Battery size={16} strokeWidth={2} />
            </div>
          </div>

          {/* Top 区域 */}
          <div className="mx-6 mt-[4vh] opacity-80 flex-shrink-0 h-[22vh] max-h-[25vh]">
            <div className="relative border-[1px] border-dashed border-gray-300 rounded-[32px] w-full h-full flex flex-col items-center justify-center">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-[1px] bg-gray-400"></div>
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-4 h-[1px] bg-gray-400"></div>
              <div className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 w-[1px] h-4 bg-gray-400"></div>
              <div className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 w-[1px] h-4 bg-gray-400"></div>
              
              <div className="w-[15vw] max-w-[66px] aspect-[1.4] bg-black/5 rounded-md flex items-center justify-center backdrop-blur-sm -mt-2">
                <Camera size={26} strokeWidth={1} className="text-gray-400" />
              </div>
              
              <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 w-[14vw] max-w-[56px] aspect-square bg-white/80 backdrop-blur rounded-full border border-gray-200 shadow-sm flex items-center justify-center">
                <User size={26} strokeWidth={1} className="text-gray-400" />
              </div>
            </div>
          </div>

          {/* Middle 区域 */}
          <div className="flex-1 flex flex-col justify-evenly min-h-0 px-6 mt-[2vh]">
            {/* Central Dashboard */}
            <div className="flex-shrink-0 px-2">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <CurrentTime className="text-[clamp(2rem,8vw,2.75rem)] leading-none font-normal text-gray-700 tracking-tight" />
                  <span className="text-[clamp(9px,2.5vw,10px)] text-gray-400 mt-1.5 font-light tracking-wide uppercase"><CurrentTime format="date" /> 四月十五</span>
                </div>
                
                <div className="flex flex-col items-center pb-0.5">
                  <span className="text-[clamp(12px,3.5vw,14px)] text-gray-800 tracking-widest font-medium">你的名字</span>
                  <span className="text-[clamp(9px,2.5vw,10px)] text-gray-400 mt-1 font-light tracking-wider">@yourID</span>
                </div>
                
                <div className="flex flex-col items-end pb-1.5">
                  <span className="text-[clamp(10px,3vw,12px)] text-gray-600 font-light tracking-widest">小雨 19°</span>
                </div>
              </div>
              
              <div className="mt-[2vh] text-center">
                <p className="text-[clamp(9px,2.5vw,11px)] text-gray-500 font-light tracking-widest">
                  淅淅沥沥的潮湿水汽，落在指尖是雨。
                </p>
              </div>
              
              <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[clamp(9px,2.5vw,10px)] text-gray-400">
                <MapPin size={10} strokeWidth={2} />
                <span className="tracking-widest">林</span>
              </div>
            </div>

            {/* App Grid Layer */}
            <div className="flex-shrink-0 mt-[2vh]">
              <div className="flex flex-col gap-[3vh] px-2">
                {/* Row 1 & 2 Wrapper */}
                <div className="flex w-full items-stretch justify-between">
                  {/* Left: Main Widget (Snow card) */}
                  <div className="w-[48%] flex relative">
                    <div className="w-full h-full max-h-[140px] sm:max-h-[20vh] min-h-0 bg-white/50 backdrop-blur-md rounded-[32px] p-4 border border-white/80 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.04)] flex flex-col relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-[#FFF0F5]/50 to-transparent"></div>
                      <div className="relative z-10 flex flex-col h-full justify-between">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-[8vw] max-w-[32px] aspect-square rounded-[20%] border border-gray-100 bg-white/80 flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.02)] shrink-0">
                            <User size={16} strokeWidth={1.5} className="text-gray-400" />
                          </div>
                          <span className="font-light text-gray-700 text-[clamp(11px,3.5vw,13px)] tracking-widest italic leading-tight">Snow</span>
                        </div>
                        <div className="flex flex-col gap-1.5 relative z-[100] mt-auto">
                          <div className="text-[clamp(10px,3vw,11px)] font-light text-gray-500 border-b border-dashed border-gray-200 pb-[2px] italic truncate">Not yesterday I learne...</div>
                          <div className="text-[clamp(10px,3vw,11px)] font-light text-gray-500 border-b border-dashed border-gray-200 pb-[2px] italic truncate">The love of bare Nove...</div>
                          <div className="text-[clamp(10px,3vw,11px)] font-light text-gray-500 italic truncate pt-[1px]">Before the coming of t...</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Right: Small Apps (2x2 grid simulated with Flex) */}
                  <div className="w-[48%] flex flex-col justify-between">
                    <div className="flex items-center justify-around w-full">
                      <AppIcon icon={<Crosshair size={24} strokeWidth={1.2} />} label="天气" />
                      <AppIcon icon={<PanelTop size={24} strokeWidth={1.2} />} label="日历" />
                    </div>
                    <div className="flex items-center justify-around w-full mt-[3vh]">
                      <AppIcon onClick={() => setCurrentScreen('wechat')} icon={<IconChat />} label="微信" />
                      <AppIcon onClick={() => setCurrentScreen('huaji')} icon={<Focus size={24} strokeWidth={1.2} />} label="花集" />
                    </div>
                  </div>
                </div>

                {/* Row 3 */}
                <div className="flex items-center justify-between w-full">
                  <div className="w-[48%] flex items-center justify-around">
                    <AppIcon onClick={() => setCurrentScreen('worldbook')} icon={<Columns size={24} strokeWidth={1.2} />} label="世界书" />
                    <AppIcon icon={<Smartphone size={24} strokeWidth={1.2} />} label="查手机" />
                  </div>
                  
                  {/* Decorative Section */}
                  <div className="w-[48%] flex items-center justify-end px-2">
                    <div className="relative w-full h-[6vh] opacity-60 pr-3">
                      <div className="absolute right-12 top-0 flex gap-6 text-gray-400">
                        <Snowflake size={12} strokeWidth={1.2} className="origin-center rotate-45" />
                        <Snowflake size={16} strokeWidth={1.2} className="mt-[3vh] origin-center rotate-[30deg]" />
                        <Snowflake size={10} strokeWidth={1.2} className="mt-1 -ml-3" />
                      </div>
                      
                      <div className="absolute right-4 bottom-1 h-full max-h-[4vh] w-[4vw] max-w-[24px] border-l border-b border-r border-gray-400 rounded-b-md rotate-[12deg] bg-white/10 flex flex-col justify-end pb-1 items-center">
                        <div className="w-[10px] h-2 absolute -top-2 border-l border-r border-t border-gray-400 rounded-t-sm"></div>
                        <div className="w-4 h-2 border-t border-b border-gray-400/50 rounded-sm opacity-60 mt-2"></div>
                      </div>
                      
                      <div className="absolute -bottom-1 right-0 w-[30vw] max-w-[144px] h-px bg-gray-300">
                        <div className="absolute -top-[0.6vh] left-5 w-[14vw] max-w-[56px] h-px bg-gray-300"></div>
                        <div className="absolute -top-[1.2vh] right-6 w-[8vw] max-w-[32px] h-px bg-gray-300"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Dock */}
          <div className="h-[10vh] min-h-[80px] flex-shrink-0 flex flex-col justify-end pb-[env(safe-area-inset-bottom,2vh)] relative z-20">
            <div className="flex justify-center gap-2 mb-[1.5vh]">
              <div className="w-[6vw] max-w-[22px] h-[5px] bg-gray-600 rounded-full"></div>
              <div className="w-[1.5vw] max-w-[6px] h-[5px] bg-gray-300 rounded-full"></div>
            </div>

            <div className="px-5 flex justify-around items-center w-full">
              <AppIcon onClick={() => setCurrentScreen('settings')} icon={<Target size={24} strokeWidth={1.2} />} label="设置" />
              <AppIcon icon={<span className="text-[24px] leading-none font-medium text-gray-700 block pt-0.5 -ml-[1px]">A</span>} label="字体" />
              <AppIcon icon={<Disc size={24} strokeWidth={1.2} />} label="主题" />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
