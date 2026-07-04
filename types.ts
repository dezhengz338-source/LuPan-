export interface Source {
  title: string;
  uri: string;
}

export interface Attachment {
  id: string;
  type: 'image' | 'pdf' | 'docx';
  mimeType: string;
  data: string; // Base64 string
  name: string;
  extractedText?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  sources?: Source[];
  attachments?: Attachment[];
  timestamp: number;
  isError?: boolean;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
}

export enum LegalCategory {
  CIVIL = '民法典',
  CRIMINAL = '刑法',
  LABOR = '劳动法',
  COMMERCIAL = '公司法',
  GENERAL = '综合法律',
}
