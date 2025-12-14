export interface Task {
  id: string;
  content: string;
  isCompleted: boolean;
  hasImage: boolean;
  imageData?: string; // Base64 string for demo purposes
  imageNote?: string;
  clientNote?: string; // Field for specific task observation/chat
  description?: string; // New field for long text block ("textão")
  timestamp: number;
}

export interface Review {
  id: string;
  authorName: string;
  content: string;
  timestamp: number;
  role: 'admin' | 'client';
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  description: string;
  tasks: Task[];
  status: 'active' | 'completed' | 'on-hold';
  themeColor: string; // Hex code for accent
  startDate?: string; // YYYY-MM-DD
  estimatedEndDate?: string; // YYYY-MM-DD
  reviews: Review[];
  hasNotification: boolean; // Controls the red dot
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // In a real app, never store plain text
  role: 'admin' | 'client';
  assignedProjectIds: string[]; // For clients, which projects they can see
  isBlocked: boolean;
}

export type ViewMode = 'admin' | 'client';
export type Theme = 'light' | 'dark';