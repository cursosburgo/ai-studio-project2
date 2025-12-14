import React, { useState, useEffect, useRef } from 'react';
import { 
  Menu, Moon, Sun, Share2, CheckCircle2, Circle, 
  Paperclip, Trash2, Eye, User as UserIcon, Calendar, Clock, Image as ImageIcon,
  ListTodo, LayoutTemplate, Pencil, Check, X, Send, MessageSquare, AlertCircle, MessageCircle, FileText
} from 'lucide-react';
import { Project, Task, ViewMode, Theme, User, Review } from './types';
import { Sidebar } from './components/Sidebar';
import { Card } from './components/Card';
import { ImageModal } from './components/ImageModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { SignInPage } from './components/SignInPage';
import { UserManagement } from './components/UserManagement';

// --- CONSTANTS ---
const LOGO_DARK = 'https://i.ibb.co/RGPHKvz1/Group-1171275442.png';
const LOGO_LIGHT = 'https://i.ibb.co/hJHTrTvN/Group-2085662770.png';

// --- DADOS DE EXEMPLO (MOCK DATA) ---
const INITIAL_PROJECTS: Project[] = [
  {
    id: '1',
    name: 'Redesign do Site',
    clientName: 'Empresa Acme',
    description: 'Reformulação completa do site corporativo, incluindo novos ativos de marca e identidade visual.',
    status: 'active',
    themeColor: '#6366f1',
    startDate: '2023-10-24',
    estimatedEndDate: '2023-11-15',
    hasNotification: false,
    reviews: [
        { id: 'r1', authorName: 'Marcello Burgo', content: 'Precisamos validar o layout até sexta.', timestamp: Date.now() - 100000, role: 'admin' }
    ],
    tasks: [
      { id: 't1', content: 'Rascunhos Iniciais de Design', isCompleted: true, hasImage: false, timestamp: Date.now(), description: 'Os rascunhos incluem 3 variações da Home e 2 variações da página de contato. Favor validar as cores.' },
      { id: 't2', content: 'Reunião de Feedback do Cliente', isCompleted: true, hasImage: true, imageData: 'https://picsum.photos/800/600', imageNote: 'Cliente gostou da paleta azul, mas quer mais espaço em branco.', timestamp: Date.now() },
      { id: 't3', content: 'Desenvolvimento Frontend - Home', isCompleted: false, hasImage: false, timestamp: Date.now() },
    ]
  },
  {
    id: '2',
    name: 'Reforma da Cozinha',
    clientName: 'Família Silva',
    description: 'Troca de azulejos, instalação de armários planejados e pintura das paredes.',
    status: 'active',
    themeColor: '#f43f5e',
    startDate: '2023-09-01',
    estimatedEndDate: '2023-12-20',
    hasNotification: true,
    reviews: [
        { id: 'r2', authorName: 'Cliente Silva', content: 'Poderiam verificar a cor da tinta? Achei muito escura.', timestamp: Date.now(), role: 'client' },
        { id: 'r3', authorName: 'Marcello Burgo', content: 'Claro! Vamos levar uma amostra mais clara amanhã.', timestamp: Date.now() + 1000, role: 'admin' }
    ],
    tasks: [
      { id: 'k1', content: 'Demolição dos armários antigos', isCompleted: true, hasImage: true, imageData: 'https://picsum.photos/800/600?random=2', imageNote: 'A parede atrás da pia precisa de reboco.', clientNote: 'Cuidado com o encanamento nessa parede!', timestamp: Date.now(), description: 'A demolição deve ser feita com cuidado para não danificar o encanamento hidráulico que passa pela parede leste.' },
      { id: 'k2', content: 'Encanamento Bruto', isCompleted: false, hasImage: false, timestamp: Date.now() },
    ]
  }
];

const INITIAL_USERS: User[] = [
  {
    id: 'u1',
    name: 'Marcello Burgo',
    email: 'marcelloburgo@gmail.com',
    password: 'Skate93341271@', 
    role: 'admin',
    assignedProjectIds: [],
    isBlocked: false
  },
  {
    id: 'u2',
    name: 'Cliente Silva',
    email: 'cliente@senviflow.com',
    password: '123',
    role: 'client',
    assignedProjectIds: ['2'], // Acesso apenas à cozinha
    isBlocked: false
  }
];

const App: React.FC = () => {
  // --- ESTADO ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('client'); // Default starts limited
  const [activeView, setActiveView] = useState<'projects' | 'users'>('projects');
  
  const [theme, setTheme] = useState<Theme>('dark'); 
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'checklist' | 'gallery'>('checklist');
  const [selectedTaskImage, setSelectedTaskImage] = useState<{task: Task} | null>(null);
  
  // Task Editing State
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  
  // Task Note (Accordion) State
  const [expandedTaskNoteId, setExpandedTaskNoteId] = useState<string | null>(null);

  // Modal State
  const [isDeleteProjectModalOpen, setIsDeleteProjectModalOpen] = useState(false);

  // Reviews State
  const [newReviewText, setNewReviewText] = useState('');
  const reviewContainerRef = useRef<HTMLDivElement>(null);

  // Form States
  const [newTaskText, setNewTaskText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<string | null>(null);

  // --- DERIVADOS ---
  const isAdmin = currentUser?.role === 'admin';
  const currentLogo = theme === 'dark' ? LOGO_DARK : LOGO_LIGHT;
  
  // Filtrar projetos baseados no usuário logado
  const visibleProjects = isAdmin 
    ? projects 
    : projects.filter(p => currentUser?.assignedProjectIds.includes(p.id));

  const activeProject = projects.find(p => p.id === activeProjectId) || visibleProjects[0];

  // --- EFEITOS ---
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Set initial active project after login
  useEffect(() => {
    if (currentUser && visibleProjects.length > 0 && !visibleProjects.find(p => p.id === activeProjectId)) {
      setActiveProjectId(visibleProjects[0].id);
    }
  }, [currentUser, visibleProjects, activeProjectId]);

  // Set permissions based on Role
  useEffect(() => {
    if (isAdmin) {
      setViewMode('admin');
    } else {
      setViewMode('client');
    }
  }, [currentUser, isAdmin]);

  // Reset tab when changing projects and CLEAR NOTIFICATION if admin
  useEffect(() => {
    setActiveTab('checklist');
    setEditingTaskId(null); // Cancel edits on switch
    setExpandedTaskNoteId(null);
    
    if (isAdmin && activeProjectId) {
      setProjects(prev => prev.map(p => 
        p.id === activeProjectId && p.hasNotification 
          ? { ...p, hasNotification: false } 
          : p
      ));
    }
  }, [activeProjectId, isAdmin]);

  // Scroll to bottom of reviews when they change
  useEffect(() => {
    if (reviewContainerRef.current) {
      reviewContainerRef.current.scrollTop = reviewContainerRef.current.scrollHeight;
    }
  }, [activeProject?.reviews]);


  // --- AUTH HANDLERS ---
  const handleLogin = async (formData: FormData) => {
    setIsLoadingAuth(true);
    setAuthError(null);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
      if (user.isBlocked) {
        alert("Sua conta foi bloqueada pelo administrador.");
        setIsLoadingAuth(false);
        return;
      }
      setCurrentUser(user);
    } else {
      alert("Email ou senha inválidos.");
    }
    setIsLoadingAuth(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveProjectId('');
  };

  // --- USER MANAGEMENT HANDLERS ---
  const handleAddUser = (user: Omit<User, 'id'>) => {
    const newUser = { ...user, id: Math.random().toString(36).substr(2, 9) };
    setUsers([...users, newUser]);
  };

  const handleUpdateUser = (userId: string, updates: Partial<User>) => {
    setUsers(users.map(u => u.id === userId ? { ...u, ...updates } : u));
  };

  const handleDeleteUser = (userId: string) => {
    setUsers(users.filter(u => u.id !== userId));
  };

  // --- PROJECT HANDLERS ---
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
  
  const handleUpdateProject = (field: keyof Project, value: any) => {
    if (viewMode === 'client') return;
    setProjects(prev => prev.map(p => 
      p.id === activeProjectId ? { ...p, [field]: value } : p
    ));
  };

  // Triggered by button
  const handleDeleteProjectClick = () => {
    if (!isAdmin || !activeProjectId) return;
    setIsDeleteProjectModalOpen(true);
  };

  // Triggered by Modal
  const confirmDeleteProject = () => {
    if (!activeProjectId) return;
    
    const newProjects = projects.filter(p => p.id !== activeProjectId);
    setProjects(newProjects);
    
    // Select another project if available
    if (newProjects.length > 0) {
      setActiveProjectId(newProjects[0].id);
    } else {
      setActiveProjectId('');
    }
  };

  const handleTaskToggle = (taskId: string) => {
    if (viewMode === 'client') return;
    setProjects(prev => prev.map(p => {
      if (p.id !== activeProjectId) return p;
      return {
        ...p,
        tasks: p.tasks.map(t => t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t)
      };
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    if (viewMode === 'client') return;
    setProjects(prev => prev.map(p => {
      if (p.id !== activeProjectId) return p;
      return { ...p, tasks: p.tasks.filter(t => t.id !== taskId) };
    }));
  };

  const startEditingTask = (task: Task) => {
    setEditingTaskId(task.id);
    setEditingContent(task.content);
  };

  const handleSaveTaskEdit = () => {
    if (!editingTaskId || !editingContent.trim()) return;

    setProjects(prev => prev.map(p => {
      if (p.id !== activeProjectId) return p;
      return {
        ...p,
        tasks: p.tasks.map(t => 
          t.id === editingTaskId ? { ...t, content: editingContent } : t
        )
      };
    }));

    setEditingTaskId(null);
    setEditingContent('');
  };

  const handleUpdateTaskNote = (taskId: string, noteContent: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== activeProjectId) return p;
      return {
        ...p,
        // Mark notification if client adds a note
        hasNotification: !isAdmin ? true : p.hasNotification,
        tasks: p.tasks.map(t => t.id === taskId ? { ...t, clientNote: noteContent } : t)
      };
    }));
  };

  const handleDeleteTaskNote = (taskId: string) => {
     if(!isAdmin) return;
     handleUpdateTaskNote(taskId, '');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPendingFile(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;

    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      content: newTaskText,
      isCompleted: false,
      hasImage: !!pendingFile,
      imageData: pendingFile || undefined,
      imageNote: pendingFile ? 'Enviado via checklist' : undefined,
      timestamp: Date.now()
    };

    setProjects(prev => prev.map(p => {
      if (p.id !== activeProjectId) return p;
      return { ...p, tasks: [...p.tasks, newTask] };
    }));

    setNewTaskText('');
    setPendingFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddProject = () => {
    const newId = Math.random().toString(36).substr(2, 9);
    const today = new Date().toISOString().split('T')[0];

    const newProject: Project = {
      id: newId,
      name: "Novo Projeto (Clique para editar)",
      clientName: "Cliente Indefinido",
      description: "Descreva o escopo do serviço aqui...",
      status: 'active',
      themeColor: '#10b981',
      startDate: today,
      hasNotification: false,
      reviews: [],
      tasks: []
    };
    
    setProjects(prev => [...prev, newProject]);
    setActiveProjectId(newId);
  };

  const handleCopyLink = () => {
    alert(`Link copiado: app.senviflow.com/projeto/${activeProjectId}`);
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewText.trim()) return;

    const newReview: Review = {
        id: Math.random().toString(36).substr(2, 9),
        authorName: currentUser?.name || 'Usuário',
        content: newReviewText,
        timestamp: Date.now(),
        role: currentUser?.role || 'client'
    };

    setProjects(prev => prev.map(p => {
        if (p.id !== activeProjectId) return p;
        return { 
            ...p, 
            reviews: [...p.reviews, newReview],
            hasNotification: !isAdmin // If client posts, flag notification. If admin, don't.
        };
    }));
    setNewReviewText('');
  };

  const handleDeleteReview = (reviewId: string) => {
      if (!isAdmin) return;
      setProjects(prev => prev.map(p => {
          if (p.id !== activeProjectId) return p;
          return {
              ...p,
              reviews: p.reviews.filter(r => r.id !== reviewId)
          };
      }));
  };

  const handleUpdateImageNote = (newNote: string) => {
    if (!selectedTaskImage) return;

    setProjects(prev => prev.map(p => {
      if (p.id !== activeProjectId) return p;
      return {
        ...p,
        // Mark notification if client edits note
        hasNotification: !isAdmin ? true : p.hasNotification,
        tasks: p.tasks.map(t => 
          t.id === selectedTaskImage.task.id 
            ? { ...t, imageNote: newNote } 
            : t
        )
      };
    }));

    // Update local state to reflect change immediately in modal if needed
    setSelectedTaskImage(prev => prev ? { ...prev, task: { ...prev.task, imageNote: newNote } } : null);
  };

  const handleUpdateTaskDescription = (newDesc: string) => {
    if (!selectedTaskImage) return;

    setProjects(prev => prev.map(p => {
      if (p.id !== activeProjectId) return p;
      return {
        ...p,
        tasks: p.tasks.map(t => 
          t.id === selectedTaskImage.task.id 
            ? { ...t, description: newDesc } 
            : t
        )
      };
    }));
    
    // Update local state
    setSelectedTaskImage(prev => prev ? { ...prev, task: { ...prev.task, description: newDesc } } : null);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '---';
    const [year, month, day] = dateString.split('-');
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day)).toLocaleDateString('pt-BR');
  };

  // --- RENDER ---

  if (!currentUser) {
    return (
      <SignInPage 
        onSignIn={handleLogin} 
        isLoading={isLoadingAuth}
        heroImageSrc="https://i.ibb.co/8LFbMcpQ/Frame-2095586271.png"
        logoSrc={currentLogo}
      />
    );
  }

  const completedCount = activeProject?.tasks.filter(t => t.isCompleted).length || 0;
  const totalCount = activeProject?.tasks.length || 0;
  const progressPercentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  const images = activeProject?.tasks.filter(t => t.hasImage && t.imageData) || [];

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-black text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300 overflow-hidden">
      
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar 
        projects={visibleProjects}
        activeProjectId={activeProjectId}
        onSelectProject={setActiveProjectId}
        onAddProject={handleAddProject}
        isMobileOpen={isMobileMenuOpen}
        closeMobile={() => setIsMobileMenuOpen(false)}
        currentUser={currentUser}
        onLogout={handleLogout}
        activeView={activeView}
        onChangeView={setActiveView}
        logoSrc={currentLogo}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Top Header */}
        <header className="flex items-center justify-between p-6 pb-2">
          <div className="flex items-center gap-4 w-full">
            <button 
              className="md:hidden p-2 bg-white dark:bg-[#1E1E1E] rounded-xl text-gray-600 dark:text-gray-300 shadow-sm"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu size={20} />
            </button>
            
            <div className="flex-1">
               <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                  <span>{activeView === 'users' ? 'Admin' : 'Espaço de Trabalho'}</span>
                  <span>/</span>
                  <span className="text-indigo-500">
                    {activeView === 'users' ? 'Gestão de Usuários' : (viewMode === 'client' ? 'Visão do Cliente' : 'Visão do Editor')}
                  </span>
               </div>
               
               {activeView === 'projects' && activeProject && (
                  viewMode === 'admin' ? (
                    <input 
                      type="text"
                      value={activeProject.name}
                      onChange={(e) => handleUpdateProject('name', e.target.value)}
                      className="text-2xl md:text-3xl font-bold bg-transparent border-b-2 border-transparent hover:border-gray-200 focus:border-indigo-500 outline-none w-full transition-colors text-gray-900 dark:text-white"
                    />
                  ) : (
                    <h2 className="text-2xl md:text-3xl font-bold truncate">{activeProject.name}</h2>
                  )
               )}
            </div>
          </div>

          <div className="flex items-center gap-3 pl-4">
             {isAdmin && activeView === 'projects' && (
                <>
                   <div className="hidden md:flex bg-gray-200 dark:bg-[#1E1E1E] p-1 rounded-full flex-shrink-0">
                      <button 
                        onClick={() => setViewMode('admin')}
                        className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${viewMode === 'admin' ? 'bg-white dark:bg-[#333] shadow-sm text-gray-900 dark:text-white' : 'text-gray-500'}`}
                      >
                        Editor
                      </button>
                      <button 
                        onClick={() => setViewMode('client')}
                        className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${viewMode === 'client' ? 'bg-indigo-500 shadow-sm text-white' : 'text-gray-500'}`}
                      >
                        Cliente
                      </button>
                   </div>
                   
                   <button 
                      onClick={handleDeleteProjectClick}
                      className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-full hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors shadow-sm"
                      title="Excluir Projeto"
                   >
                      <Trash2 size={18} />
                   </button>
                </>
             )}

             <button 
                onClick={toggleTheme}
                className="p-3 bg-white dark:bg-[#1E1E1E] rounded-full hover:scale-105 transition-transform shadow-sm text-gray-600 dark:text-gray-300 flex-shrink-0"
             >
                {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
             </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 pt-2">
           <div className="max-w-7xl mx-auto">
              
              {/* ADMIN VIEW: USER MANAGEMENT */}
              {activeView === 'users' && isAdmin ? (
                <UserManagement 
                  users={users} 
                  projects={projects}
                  onAddUser={handleAddUser}
                  onUpdateUser={handleUpdateUser}
                  onDeleteUser={handleDeleteUser}
                  currentUserId={currentUser.id}
                />
              ) : (
                /* PROJECT VIEW */
                activeProject ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-min">
                      
                      {/* 1. Progress Card - UPDATED WITH BACKGROUND IMAGE AND NO ICON */}
                      <Card 
                        className="md:col-span-1 text-white border-none shadow-indigo-500/20 bg-cover bg-center"
                        style={{ backgroundImage: "url('https://i.ibb.co/gZbZskR1/Captura-de-tela-2025-12-13-161243.png')" }}
                      >
                          <div className="flex flex-col h-full justify-between min-h-[160px]">
                              <div className="flex justify-end items-start">
                                  {/* ICON REMOVED AS REQUESTED */}
                                  
                                  <button 
                                    onClick={() => viewMode === 'admin' && handleUpdateProject('status', activeProject.status === 'active' ? 'completed' : 'active')}
                                    className={`text-xs font-medium px-2 py-1 rounded-full backdrop-blur-md uppercase transition-colors ${viewMode === 'admin' ? 'cursor-pointer hover:bg-white/20' : 'cursor-default'} ${activeProject.status === 'active' ? 'bg-black/20' : 'bg-green-500/50'}`}
                                  >
                                    {activeProject.status === 'active' ? 'Em Andamento' : 'Concluído'}
                                  </button>
                              </div>
                              <div>
                                  <div className="flex items-end gap-2 mb-1">
                                      <span className="text-4xl font-bold">{progressPercentage}%</span>
                                      <span className="text-indigo-100 mb-1.5 font-medium">Concluído</span>
                                  </div>
                                  <div className="w-full bg-black/20 h-2 rounded-full overflow-hidden">
                                      <div 
                                        className="bg-white h-full rounded-full transition-all duration-1000 ease-out"
                                        style={{ width: `${progressPercentage}%` }}
                                      />
                                  </div>
                                  <p className="mt-2 text-xs text-indigo-100 opacity-80">
                                    {completedCount} de {totalCount} tarefas finalizadas
                                  </p>
                              </div>
                          </div>
                      </Card>

                      {/* 2. Project Details Card */}
                      <Card title="Detalhes do Projeto" className="md:col-span-2">
                          <div className="flex flex-col md:flex-row gap-6">
                            <div className="flex-1 space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-[#2A2A2A] flex items-center justify-center text-gray-500 flex-shrink-0">
                                        <UserIcon size={18} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-xs text-gray-400">Cliente</p>
                                        {viewMode === 'admin' ? (
                                          <input 
                                            type="text" 
                                            value={activeProject.clientName}
                                            onChange={(e) => handleUpdateProject('clientName', e.target.value)}
                                            className="font-semibold bg-transparent border-b border-dashed border-gray-300 dark:border-gray-700 w-full focus:border-indigo-500 outline-none text-gray-900 dark:text-white"
                                          />
                                        ) : (
                                          <p className="font-semibold">{activeProject.clientName}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex gap-4">
                                  <div className="flex items-center gap-3 flex-1">
                                      <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-[#2A2A2A] flex items-center justify-center text-gray-500 flex-shrink-0">
                                          <Calendar size={18} />
                                      </div>
                                      <div className="flex-1">
                                          <p className="text-xs text-gray-400">Início</p>
                                          {viewMode === 'admin' ? (
                                            <input 
                                              type="date"
                                              value={activeProject.startDate || ''}
                                              onChange={(e) => handleUpdateProject('startDate', e.target.value)}
                                              className="font-semibold bg-transparent border-b border-dashed border-gray-300 dark:border-gray-700 w-full focus:border-indigo-500 outline-none text-gray-900 dark:text-white text-sm"
                                            />
                                          ) : (
                                            <p className="font-semibold text-sm">{formatDate(activeProject.startDate)}</p>
                                          )}
                                      </div>
                                  </div>
                                  <div className="flex items-center gap-3 flex-1">
                                      <div className="flex-1">
                                          <p className="text-xs text-gray-400">Previsão Término</p>
                                          {viewMode === 'admin' ? (
                                            <input 
                                              type="date"
                                              value={activeProject.estimatedEndDate || ''}
                                              onChange={(e) => handleUpdateProject('estimatedEndDate', e.target.value)}
                                              className="font-semibold bg-transparent border-b border-dashed border-gray-300 dark:border-gray-700 w-full focus:border-indigo-500 outline-none text-gray-900 dark:text-white text-sm"
                                            />
                                          ) : (
                                            <p className="font-semibold text-sm">{formatDate(activeProject.estimatedEndDate)}</p>
                                          )}
                                      </div>
                                  </div>
                                </div>
                            </div>

                            <div className="flex-1 bg-gray-50 dark:bg-[#252525] p-4 rounded-2xl flex flex-col">
                                {viewMode === 'admin' ? (
                                  <textarea 
                                    value={activeProject.description}
                                    onChange={(e) => handleUpdateProject('description', e.target.value)}
                                    className="flex-1 w-full bg-transparent border-none outline-none resize-none text-sm text-gray-600 dark:text-gray-300"
                                    placeholder="Adicione uma descrição para o projeto..."
                                  />
                                ) : (
                                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                                      {activeProject.description}
                                  </p>
                                )}
                                
                                <div className="mt-4 flex gap-2">
                                    <button 
                                      onClick={handleCopyLink}
                                      className="flex-1 py-2 bg-white dark:bg-[#333] rounded-xl text-xs font-semibold shadow-sm hover:shadow transition-all flex items-center justify-center gap-2"
                                    >
                                        <Share2 size={14} />
                                        Link
                                    </button>
                                </div>
                            </div>
                          </div>
                      </Card>

                      {/* 3. Main Area: Checklist or Gallery */}
                      <Card 
                        className="md:col-span-2 md:row-span-2 min-h-[400px]"
                        action={
                            <div className="flex items-center gap-2 bg-gray-100 dark:bg-[#2A2A2A] p-1 rounded-xl">
                                <button
                                    onClick={() => setActiveTab('checklist')}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                        activeTab === 'checklist' 
                                        ? 'bg-white dark:bg-[#333] shadow-sm text-indigo-600 dark:text-indigo-400' 
                                        : 'text-gray-500'
                                    }`}
                                >
                                    <ListTodo size={14} />
                                    Tarefas
                                </button>
                                <button
                                    onClick={() => setActiveTab('gallery')}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                        activeTab === 'gallery' 
                                        ? 'bg-white dark:bg-[#333] shadow-sm text-indigo-600 dark:text-indigo-400' 
                                        : 'text-gray-500'
                                    }`}
                                >
                                    <LayoutTemplate size={14} />
                                    Galeria
                                </button>
                            </div>
                        }
                      >
                          {activeTab === 'checklist' ? (
                              <>
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">Checklist de Serviços</h3>
                                <div className="space-y-3">
                                    {activeProject.tasks.map(task => (
                                        <div key={task.id} className="flex flex-col gap-2">
                                            {/* Main Task Row */}
                                            <div 
                                              className={`
                                                  group flex items-start gap-4 p-4 rounded-2xl transition-all duration-200 border relative
                                                  ${task.isCompleted 
                                                      ? 'bg-gray-50 dark:bg-[#161616] border-transparent opacity-70' 
                                                      : 'bg-white dark:bg-[#252525] border-gray-100 dark:border-[#333] hover:border-indigo-500/30'
                                                  }
                                              `}
                                            >
                                                <button 
                                                  onClick={() => handleTaskToggle(task.id)}
                                                  disabled={viewMode === 'client'}
                                                  className={`mt-1 flex-shrink-0 transition-colors ${viewMode === 'client' ? 'cursor-default' : 'cursor-pointer'}`}
                                                >
                                                    {task.isCompleted ? (
                                                        <CheckCircle2 className="text-green-500" size={24} />
                                                    ) : (
                                                        <Circle className="text-gray-300 dark:text-gray-600" size={24} />
                                                    )}
                                                </button>
                                                
                                                <div className="flex-1 pt-1 min-w-0">
                                                    {editingTaskId === task.id ? (
                                                      <div className="flex items-center gap-2">
                                                        <input 
                                                          type="text" 
                                                          value={editingContent}
                                                          onChange={(e) => setEditingContent(e.target.value)}
                                                          autoFocus
                                                          className="flex-1 bg-transparent border-b border-indigo-500 outline-none text-sm text-gray-800 dark:text-white"
                                                        />
                                                        <button onClick={handleSaveTaskEdit} className="p-1 text-green-500 hover:bg-green-500/10 rounded">
                                                          <Check size={16} />
                                                        </button>
                                                        <button onClick={() => setEditingTaskId(null)} className="p-1 text-red-500 hover:bg-red-500/10 rounded">
                                                          <X size={16} />
                                                        </button>
                                                      </div>
                                                    ) : (
                                                      <p className={`text-sm font-medium transition-all ${task.isCompleted ? 'line-through text-gray-400' : 'text-gray-800 dark:text-gray-200'}`}>
                                                          {task.content}
                                                      </p>
                                                    )}

                                                    <div className="flex items-center gap-4 mt-2">
                                                        <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                                            <Clock size={10} />
                                                            {new Date(task.timestamp).toLocaleDateString()}
                                                        </span>
                                                        
                                                        {(task.hasImage || task.description) && (
                                                            <button 
                                                              onClick={() => setSelectedTaskImage({ task })}
                                                              className="text-[10px] text-indigo-500 font-medium flex items-center gap-1 hover:underline whitespace-nowrap"
                                                            >
                                                                <Paperclip size={10} />
                                                                Texto e imagem anexada
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Action Buttons */}
                                                <div className="flex items-center gap-1">
                                                     {/* Client Note Toggle */}
                                                     <button 
                                                       onClick={() => setExpandedTaskNoteId(expandedTaskNoteId === task.id ? null : task.id)}
                                                       className={`p-2 transition-all rounded-full ${task.clientNote ? 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'text-gray-300 dark:text-gray-600 hover:bg-gray-100 dark:hover:bg-[#333]'}`}
                                                       title="Observações da Tarefa"
                                                     >
                                                        <MessageCircle size={16} className={task.clientNote ? 'fill-indigo-500' : ''} />
                                                     </button>

                                                    {viewMode === 'admin' && editingTaskId !== task.id && (
                                                        <>
                                                          <button 
                                                            onClick={() => setSelectedTaskImage({task})}
                                                            className="p-2 text-gray-400 hover:text-indigo-500 transition-all opacity-0 group-hover:opacity-100"
                                                            title="Adicionar Documento/Detalhes"
                                                          >
                                                              <FileText size={16} />
                                                          </button>
                                                          <button 
                                                            onClick={() => startEditingTask(task)}
                                                            className="p-2 text-gray-400 hover:text-indigo-500 transition-all opacity-0 group-hover:opacity-100"
                                                            title="Editar tarefa"
                                                          >
                                                              <Pencil size={16} />
                                                          </button>
                                                          <button 
                                                            onClick={() => handleDeleteTask(task.id)}
                                                            className="p-2 text-gray-400 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                                                            title="Excluir tarefa"
                                                          >
                                                              <Trash2 size={16} />
                                                          </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Expandable Task Note Area */}
                                            {expandedTaskNoteId === task.id && (
                                                <div className="ml-12 mr-2 p-3 bg-gray-50 dark:bg-[#1A1A1A] rounded-xl border border-gray-100 dark:border-[#333] animate-in slide-in-from-top-2 duration-200">
                                                    <div className="flex justify-between items-center mb-2">
                                                        <span className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
                                                            <MessageSquare size={12} /> Observação da Tarefa
                                                        </span>
                                                        {isAdmin && task.clientNote && (
                                                            <button 
                                                                onClick={() => handleDeleteTaskNote(task.id)}
                                                                className="text-gray-400 hover:text-red-500 transition-colors"
                                                                title="Limpar observação"
                                                            >
                                                                <Trash2 size={12} />
                                                            </button>
                                                        )}
                                                    </div>
                                                    <textarea 
                                                        value={task.clientNote || ''}
                                                        onChange={(e) => handleUpdateTaskNote(task.id, e.target.value)}
                                                        placeholder="Adicione uma observação específica sobre esta tarefa..."
                                                        className="w-full bg-white dark:bg-[#121212] border border-gray-200 dark:border-[#333] rounded-lg p-3 text-sm focus:border-indigo-500 outline-none resize-none h-20"
                                                    />
                                                    <div className="flex justify-end mt-2">
                                                        <button 
                                                            onClick={() => setExpandedTaskNoteId(null)}
                                                            className="text-xs font-medium text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                                                        >
                                                            Fechar
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {activeProject.tasks.length === 0 && (
                                        <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-[#333] rounded-2xl">
                                            <p className="text-gray-400 text-sm">Nenhuma tarefa listada para este serviço.</p>
                                        </div>
                                    )}
                                </div>

                                {viewMode === 'admin' && (
                                    <form onSubmit={handleAddTask} className="mt-6 flex items-center gap-3 bg-gray-50 dark:bg-[#121212] p-2 pr-4 rounded-2xl border border-gray-200 dark:border-[#333] focus-within:border-indigo-500 transition-colors">
                                      <div className="relative">
                                          <input 
                                              type="file" 
                                              ref={fileInputRef}
                                              className="hidden"
                                              accept="image/*"
                                              onChange={handleFileUpload}
                                          />
                                          <button 
                                              type="button"
                                              onClick={() => fileInputRef.current?.click()}
                                              className={`p-3 rounded-xl hover:bg-gray-200 dark:hover:bg-[#2A2A2A] transition-colors ${pendingFile ? 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'text-gray-400'}`}
                                          >
                                              <Paperclip size={20} />
                                          </button>
                                          {pendingFile && <div className="absolute top-0 right-0 w-2 h-2 bg-indigo-500 rounded-full" />}
                                      </div>
                                      
                                      <input 
                                          type="text" 
                                          value={newTaskText}
                                          onChange={(e) => setNewTaskText(e.target.value)}
                                          placeholder="Adicionar nova tarefa..."
                                          className="flex-1 bg-transparent border-none outline-none text-sm text-gray-800 dark:text-white placeholder-gray-400"
                                      />
                                      
                                      <button 
                                          type="submit"
                                          disabled={!newTaskText.trim()}
                                          className="text-sm font-semibold text-indigo-500 disabled:opacity-50 hover:text-indigo-600"
                                      >
                                          Adicionar
                                      </button>
                                    </form>
                                )}
                              </>
                          ) : (
                              <>
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">Galeria Visual</h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                    {images.map(task => (
                                        <button 
                                            key={task.id}
                                            onClick={() => setSelectedTaskImage({ task })}
                                            className="relative aspect-square rounded-2xl overflow-hidden group border border-gray-100 dark:border-[#333]"
                                        >
                                            <img 
                                                src={task.imageData} 
                                                alt={task.content} 
                                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                                                <p className="text-white text-xs font-medium truncate w-full text-left">{task.content}</p>
                                            </div>
                                            <div className="absolute top-2 right-2 bg-black/40 backdrop-blur-md p-1.5 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Eye size={14} />
                                            </div>
                                        </button>
                                    ))}
                                    {images.length === 0 && (
                                        <div className="col-span-full py-12 flex flex-col items-center justify-center text-gray-400">
                                            <ImageIcon size={48} className="mb-3 opacity-20" />
                                            <p className="text-sm">Nenhuma imagem visual disponível.</p>
                                        </div>
                                    )}
                                </div>
                              </>
                          )}
                      </Card>

                      {/* 4. Status Card & Reviews */}
                      <div className="md:col-span-1 flex flex-col gap-6">
                        {/* Status Card */}
                        <Card className="flex flex-col justify-center items-center bg-gray-900 dark:bg-gray-800 text-white min-h-[160px]">
                            <div className="text-center">
                                <Eye size={32} className="mx-auto mb-3 text-gray-400" />
                                <h4 className="text-lg font-bold mb-1">Modo: {viewMode === 'client' ? 'Cliente' : 'Editor'}</h4>
                                <p className="text-xs text-gray-400 px-4">
                                  {viewMode === 'client' ? 'Edição desativada.' : 'Acesso total de gerenciamento.'}
                                </p>
                            </div>
                        </Card>

                        {/* Reviews Card - CHAT STYLE */}
                        <Card title="Chat & Revisões" className="flex-1 flex flex-col min-h-[350px]">
                             <div 
                                ref={reviewContainerRef}
                                className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 max-h-[300px] custom-scrollbar"
                             >
                                {activeProject.reviews.length === 0 && (
                                    <div className="text-center text-gray-400 text-xs py-8">
                                        <MessageSquare size={24} className="mx-auto mb-2 opacity-30" />
                                        Nenhuma mensagem ainda.
                                    </div>
                                )}
                                {activeProject.reviews.map(review => {
                                    const isMe = currentUser.name === review.authorName;
                                    return (
                                        <div 
                                            key={review.id} 
                                            className={`flex group ${isMe ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div className={`
                                                relative max-w-[85%] p-3 rounded-2xl text-xs
                                                ${isMe 
                                                    ? 'bg-indigo-500 text-white rounded-br-none' 
                                                    : 'bg-gray-100 dark:bg-[#2A2A2A] text-gray-800 dark:text-gray-200 rounded-bl-none'
                                                }
                                            `}>
                                                <div className="flex justify-between items-start gap-4 mb-1">
                                                    <span className={`font-bold text-[10px] ${isMe ? 'opacity-70' : 'text-indigo-500'}`}>
                                                        {review.authorName}
                                                    </span>
                                                    {isAdmin && (
                                                        <button 
                                                            onClick={() => handleDeleteReview(review.id)}
                                                            className="opacity-0 group-hover:opacity-100 text-red-300 hover:text-red-100 transition-opacity"
                                                        >
                                                            <Trash2 size={10} />
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="leading-relaxed whitespace-pre-wrap">{review.content}</p>
                                                <div className={`text-[9px] mt-1 text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                                                    {new Date(review.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                             </div>

                             <form onSubmit={handleAddReview} className="mt-auto relative">
                                <input 
                                    type="text" 
                                    value={newReviewText}
                                    onChange={(e) => setNewReviewText(e.target.value)}
                                    placeholder="Digite uma mensagem..."
                                    className="w-full pl-4 pr-10 py-3 bg-gray-50 dark:bg-[#121212] rounded-xl text-sm border border-transparent focus:border-indigo-500 focus:bg-white dark:focus:bg-black outline-none transition-all"
                                />
                                <button 
                                    type="submit"
                                    disabled={!newReviewText.trim()}
                                    className="absolute right-2 top-2 p-1.5 bg-indigo-500 text-white rounded-lg disabled:opacity-50 hover:bg-indigo-600 transition-colors"
                                >
                                    <Send size={14} />
                                </button>
                             </form>
                        </Card>
                      </div>

                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400">
                    <div className="text-center">
                       <p className="text-lg font-medium">Selecione um projeto</p>
                       <p className="text-sm">ou crie um novo no menu lateral</p>
                    </div>
                  </div>
                )
              )}
           </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      <ConfirmationModal 
        isOpen={isDeleteProjectModalOpen}
        onClose={() => setIsDeleteProjectModalOpen(false)}
        onConfirm={confirmDeleteProject}
        title="Excluir Projeto"
        message="Tem certeza que deseja excluir este projeto permanentemente? Todas as tarefas e dados serão perdidos. Esta ação não pode ser desfeita."
        confirmLabel="Sim, Excluir"
      />

      {/* Image Modal with Annotation Support */}
      <ImageModal 
        isOpen={!!selectedTaskImage}
        onClose={() => setSelectedTaskImage(null)}
        imageUrl={selectedTaskImage?.task.imageData}
        note={selectedTaskImage?.task.imageNote}
        title={selectedTaskImage?.task.content}
        description={selectedTaskImage?.task.description}
        isEditable={viewMode === 'admin'} 
        onSaveNote={handleUpdateImageNote}
        onSaveDescription={handleUpdateTaskDescription}
      />
    </div>
  );
};

export default App;