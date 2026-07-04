import React, { useEffect, useRef } from 'react';
import { Message, LegalCategory, Attachment } from '../types';
import { UserIcon, ScaleIcon, LinkIcon, FileTextIcon } from './Icons';

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  activeCategory: LegalCategory;
  onSuggestionClick: (text: string) => void;
}

const CATEGORY_SUGGESTIONS: Record<LegalCategory, string[]> = {
  [LegalCategory.GENERAL]: [
    "分析这个案件的诉讼时效",
    "帮我列一份证据清单",
    "起草一份借款合同纠纷起诉状",
    "对方欠钱不还，我该怎么收集证据？"
  ],
  [LegalCategory.CIVIL]: [
    "离婚协议书需要包含哪些关键条款？",
    "遗产继承纠纷，如何确定遗产范围？",
    "房屋买卖合同违约，定金能退吗？",
    "被狗咬伤，如何主张赔偿？"
  ],
  [LegalCategory.CRIMINAL]: [
    "醉驾会被判刑吗？缓刑条件是什么？",
    "什么是正当防卫？如何界定？",
    "遭遇电信诈骗，第一时间该做什么？",
    "刑事案件家属什么时候可以请律师？"
  ],
  [LegalCategory.LABOR]: [
    "公司无故辞退，赔偿金标准是什么？",
    "未签劳动合同，如何主张双倍工资？",
    "工伤认定流程和赔偿标准",
    "竞业协议的补偿金最低是多少？"
  ],
  [LegalCategory.COMMERCIAL]: [
    "股权转让协议有哪些风险点？",
    "公司破产，员工工资怎么清偿？",
    "股东知情权包括哪些内容？",
    "如何防范商业合同欺诈？"
  ]
};

const MessageList: React.FC<MessageListProps> = ({ messages, isLoading, activeCategory, onSuggestionClick }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const renderAttachments = (attachments?: Attachment[]) => {
    if (!attachments || attachments.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-2 mb-3">
        {attachments.map((att) => (
          <div key={att.id} className="relative group overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            {att.type === 'image' ? (
              <img src={att.data} alt={att.name} className="h-24 w-auto object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
            ) : (
              <div className="h-24 w-24 flex flex-col items-center justify-center p-2 text-slate-500 bg-white">
                <FileTextIcon className="w-8 h-8 mb-1" />
                <span className="text-[10px] text-center w-full truncate">{att.name}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const formatContent = (text: string) => {
    // Advanced formatting for Markdown-like features
    const lines = text.split('\n');
    let inTable = false;
    let tableRows: string[][] = [];
    const formattedElements: React.ReactNode[] = [];

    const flushTable = () => {
      if (tableRows.length > 0) {
        const [header, separator, ...rows] = tableRows;
        if(header && separator) {
           formattedElements.push(
            <div key={`table-${Date.now()}-${formattedElements.length}`} className="overflow-x-auto my-4 border border-slate-200 rounded-lg shadow-sm">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase">
                  <tr>
                    {header.map((h, i) => <th key={i} className="px-4 py-2 border-b border-slate-200">{h.trim()}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50 bg-white">
                      {row.map((cell, cIdx) => <td key={cIdx} className="px-4 py-2 text-slate-600">{cell.trim()}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        tableRows = [];
      }
      inTable = false;
    };

    lines.forEach((line, i) => {
      // Table detection
      if (line.trim().startsWith('|')) {
        inTable = true;
        tableRows.push(line.split('|').filter(c => c.trim() !== ''));
        return;
      } else if (inTable) {
        flushTable();
      }

      // Headers
      if (line.startsWith('### ')) {
        formattedElements.push(<h3 key={i} className="text-md font-bold text-indigo-800 mt-4 mb-2">{line.replace('### ', '')}</h3>);
        return;
      }
      if (line.startsWith('## ')) {
        formattedElements.push(<h2 key={i} className="text-lg font-bold text-slate-800 mt-5 mb-3 border-b border-slate-200 pb-1">{line.replace('## ', '')}</h2>);
        return;
      }

      // Bold text handling
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = line.split(boldRegex);
      const content = parts.map((part, index) => {
        if (index % 2 === 1) return <strong key={index} className="font-bold text-slate-900">{part}</strong>;
        return part;
      });

      // Lists
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        formattedElements.push(<li key={i} className="ml-4 list-disc pl-1 mb-1 text-slate-700">{content}</li>);
      } else {
        formattedElements.push(<p key={i} className={`mb-2 min-h-[1.2em] text-slate-700 leading-relaxed ${line.trim() === '' ? 'h-2' : ''}`}>{content}</p>);
      }
    });

    // Flush if table was last
    if (inTable) flushTable();

    return formattedElements;
  };

  if (messages.length === 0) {
    const suggestions = CATEGORY_SUGGESTIONS[activeCategory] || CATEGORY_SUGGESTIONS[LegalCategory.GENERAL];

    return (
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center p-8 text-slate-400">
        <ScaleIcon className="w-24 h-24 mb-6 opacity-20 text-indigo-900" />
        <h2 className="text-2xl font-serif text-slate-700 mb-2">律盘 AI 法律助手</h2>
        <p className="text-center max-w-md mb-8">
          当前分类：<span className="font-bold text-indigo-600">{activeCategory}</span>
        </p>
        <div className="flex flex-col gap-4 w-full max-w-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {suggestions.map((text, idx) => (
               <div 
                 key={idx}
                 onClick={() => onSuggestionClick(text)}
                 className="p-4 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-indigo-400 hover:shadow-md hover:text-indigo-700 transition-all cursor-pointer"
               >
                 "{text}"
               </div>
            ))}
          </div>
          <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg text-sm text-indigo-800 flex items-start gap-2">
            <div className="mt-0.5"><FileTextIcon className="w-4 h-4"/></div>
            <p>提示：您可以上传 .docx 格式的起诉状、合同或案件材料，让我帮您分析案情、提取要素或生成证据清单。</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-6 bg-slate-50">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex w-full ${
            msg.role === 'user' ? 'justify-end' : 'justify-start'
          }`}
        >
          <div
            className={`flex max-w-[95%] md:max-w-[85%] ${
              msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
            } gap-3`}
          >
            {/* Avatar */}
            <div
              className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-amber-500'
              }`}
            >
              {msg.role === 'user' ? <UserIcon className="w-5 h-5" /> : <ScaleIcon className="w-5 h-5" />}
            </div>

            {/* Bubble */}
            <div
              className={`flex flex-col p-4 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-none'
                  : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
              } ${msg.isError ? 'bg-red-50 border-red-200 text-red-800' : ''}`}
            >
              {/* Attachments (e.g. uploaded images) */}
              {renderAttachments(msg.attachments)}

              <div className="prose prose-sm max-w-none text-inherit">
                 {formatContent(msg.content)}
              </div>

              {/* Sources Section */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400 flex items-center gap-1">
                    <LinkIcon className="w-3 h-3" /> 参考来源
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {msg.sources.map((source, idx) => (
                      <a
                        key={idx}
                        href={source.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 text-indigo-700 rounded-md truncate max-w-[200px] border border-slate-200 transition-colors"
                        title={source.title}
                      >
                        {source.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      
      {isLoading && (
        <div className="flex w-full justify-start">
           <div className="flex flex-row gap-3 max-w-[80%]">
             <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-800 text-amber-500 flex items-center justify-center">
                <ScaleIcon className="w-5 h-5" />
             </div>
             <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm flex items-center gap-2">
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></span>
                <span className="text-xs text-slate-400 ml-2">正在详细分析法律要素与证据...</span>
             </div>
           </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;
