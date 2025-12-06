import React, { useState, useCallback, useRef } from 'react';
import { sendMessageToGemini } from './services/geminiService';
import { Message, LegalCategory, Attachment } from './types';
import MessageList from './components/MessageList';
import Sidebar from './components/Sidebar';
import { 
  SendIcon, 
  MenuIcon, 
  PaperClipIcon, 
  ChartIcon, 
  FileTextIcon, 
  ShieldIcon, 
  DownloadIcon,
  XIcon
} from './components/Icons';

function App() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeCategory, setActiveCategory] = useState<LegalCategory>(LegalCategory.GENERAL);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = useCallback(async (textOverride?: string, attachmentOverride?: Attachment[]) => {
    const textToSend = textOverride || input;
    const currentAttachments = attachmentOverride || attachments;

    if ((!textToSend.trim() && currentAttachments.length === 0) || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      attachments: currentAttachments,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textOverride) {
      setInput('');
      setAttachments([]);
    }
    setIsLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      
      const response = await sendMessageToGemini(userMessage.content, history, activeCategory, currentAttachments);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: response.text,
        sources: response.sources,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: "抱歉，分析过程中出现错误。请稍后重试。",
        timestamp: Date.now(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, messages, activeCategory, attachments]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (text: string) => {
    handleSend(text);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const base64 = loadEvent.target?.result as string;
        const type = file.type.includes('pdf') ? 'pdf' : 'image';
        
        setAttachments(prev => [...prev, {
          id: Date.now().toString() + Math.random(),
          name: file.name,
          mimeType: file.type,
          type,
          data: base64
        }]);
      };
      reader.readAsDataURL(file);
    });
    
    // Reset input
    if(fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const handleExport = () => {
    if (messages.length === 0) return;
    const text = messages.map(m => `[${m.role === 'user' ? '我' : '律盘'}] ${new Date(m.timestamp).toLocaleString()}\n${m.content}\n`).join('\n---\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `律盘咨询记录-${new Date().toISOString().slice(0,10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Quick Action Handlers
  const handleQuickAction = (action: string) => {
    let prompt = "";
    switch(action) {
      case 'analyze': prompt = "请帮我全方位分析这个案件，拆解【法律关系】、【客观事实】、【责任承担】，并预判【争议焦点】。"; break;
      case 'evidence': prompt = "请根据案情整理一份【证据清单】，表格形式，包含证据名称、证明目的和来源。"; break;
      case 'timeline': prompt = "请根据案情梳理【时间轴】（Timeline）和人物【关系图】。"; break;
      case 'draft': prompt = "请基于上述案情，帮我起草一份正式的法律文书（如起诉状或律师函），注意格式规范。"; break;
    }
    handleSend(prompt);
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <Sidebar 
        activeCategory={activeCategory} 
        onSelectCategory={setActiveCategory}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Content */}
      <div className="flex flex-col flex-1 w-full min-w-0">
        
        {/* Header */}
        <header className="bg-white border-b border-slate-200 p-4 shadow-sm z-10 sticky top-0 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <MenuIcon className="w-6 h-6" />
            </button>
            <h1 className="text-lg font-serif font-bold text-slate-800 lg:hidden">律盘</h1>
            <span className="hidden lg:block text-slate-500 text-sm font-medium px-3 py-1 bg-slate-100 rounded-full border border-slate-200">
              {activeCategory}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleExport}
              title="导出咨询记录"
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1 text-sm"
            >
              <DownloadIcon className="w-4 h-4" /> <span className="hidden sm:inline">导出记录</span>
            </button>
            <div className="text-xs text-slate-400 border border-slate-200 px-3 py-1 rounded-full bg-slate-50 hidden sm:block">
              Gemini 2.5 Pro
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <main className="flex-1 overflow-hidden flex flex-col relative">
          <MessageList 
            messages={messages} 
            isLoading={isLoading} 
            activeCategory={activeCategory}
            onSuggestionClick={handleSuggestionClick}
          />
          
          {/* Input & Tools Area */}
          <div className="bg-white border-t border-slate-100 shadow-lg z-20">
            {/* Quick Tools Toolbar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-50 overflow-x-auto no-scrollbar bg-slate-50/50">
              <button onClick={() => handleQuickAction('analyze')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-indigo-100 text-indigo-700 rounded-full text-xs font-medium hover:bg-indigo-50 shadow-sm whitespace-nowrap">
                <ShieldIcon className="w-3.5 h-3.5" /> 案件分析
              </button>
              <button onClick={() => handleQuickAction('evidence')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-full text-xs font-medium hover:bg-slate-50 shadow-sm whitespace-nowrap">
                <FileTextIcon className="w-3.5 h-3.5" /> 证据清单
              </button>
              <button onClick={() => handleQuickAction('timeline')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-full text-xs font-medium hover:bg-slate-50 shadow-sm whitespace-nowrap">
                <ChartIcon className="w-3.5 h-3.5" /> 诉讼可视化
              </button>
              <button onClick={() => handleQuickAction('draft')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-full text-xs font-medium hover:bg-slate-50 shadow-sm whitespace-nowrap">
                <PaperClipIcon className="w-3.5 h-3.5" /> 文书起草
              </button>
            </div>

            {/* Input Box */}
            <div className="p-4">
              {attachments.length > 0 && (
                <div className="flex gap-2 mb-2 overflow-x-auto pb-2">
                  {attachments.map(att => (
                    <div key={att.id} className="relative group shrink-0">
                      <div className="h-16 w-16 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center">
                         {att.type === 'image' ? (
                           <img src={att.data} alt={att.name} className="h-full w-full object-cover" />
                         ) : (
                           <FileTextIcon className="w-6 h-6 text-slate-400" />
                         )}
                      </div>
                      <button 
                        onClick={() => removeAttachment(att.id)}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-sm hover:bg-red-600"
                      >
                        <XIcon className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="relative flex items-end gap-2 bg-slate-50 border border-slate-200 p-2 rounded-2xl focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent transition-all shadow-sm max-w-4xl mx-auto w-full">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors mb-1"
                  title="上传案件材料 (图片/PDF)"
                >
                  <PaperClipIcon className="w-5 h-5" />
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                  accept="image/*,application/pdf"
                  multiple
                />
                
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="输入案情，或上传合同/起诉状照片..."
                  className="w-full bg-transparent border-none focus:ring-0 resize-none max-h-32 text-slate-700 placeholder-slate-400 py-3 pl-2"
                  rows={1}
                  style={{ minHeight: '48px' }}
                />
                <button
                  onClick={() => handleSend()}
                  disabled={(!input.trim() && attachments.length === 0) || isLoading}
                  className={`p-3 rounded-xl mb-1 flex-shrink-0 transition-colors ${
                    (input.trim() || attachments.length > 0) && !isLoading
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <SendIcon className="w-5 h-5" />
                </button>
              </div>
              <p className="text-center text-[10px] text-slate-400 mt-2">
                支持上传图片与PDF。AI生成内容仅供参考，不作为法律依据。
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;