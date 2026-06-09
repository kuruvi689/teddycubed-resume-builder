import React, { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Home, LayoutDashboard, Plus, Search, Shield, Trash2, Users } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { Resume, UserProfile } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';

type AdminTab = 'users' | 'resumes' | 'templates';

export default function Admin() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    previewUrl: '',
    isActive: true,
  });
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'info' as 'danger' | 'warning' | 'info',
  });
  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersSnap, resumesSnap, templatesSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'resumes')),
        getDocs(collection(db, 'templates')),
      ]);

      setUsers(usersSnap.docs.map((snapshot) => snapshot.data() as UserProfile));
      setResumes(resumesSnap.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() } as Resume)));
      setTemplates(templatesSnap.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin collections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkAdmin = async () => {
      if (!auth.currentUser) {
        navigate('/');
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        const currentUserProfile = userDoc.data() as UserProfile;

        if (currentUserProfile?.role === 'admin' || auth.currentUser.email === 'ssivanesh544@gmail.com') {
          setIsAdmin(true);
          fetchData();
        } else {
          navigate('/dashboard');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'users');
        navigate('/dashboard');
      }
    };

    checkAdmin();
  }, [navigate]);

  const addTemplate = async () => {
    if (!newTemplate.name.trim()) return;
    try {
      const templateRef = doc(collection(db, 'templates'));
      const templateData = {
        ...newTemplate,
        name: newTemplate.name.trim(),
        description: newTemplate.description.trim(),
        previewUrl: newTemplate.previewUrl.trim(),
        id: templateRef.id,
        createdAt: new Date(),
      };
      await setDoc(templateRef, templateData);
      setTemplates([...templates, templateData]);
      setShowTemplateModal(false);
      setNewTemplate({ name: '', description: '', previewUrl: '', isActive: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'templates');
    }
  };

  const confirmDelete = (title: string, message: string, onConfirm: () => Promise<void>) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      type: 'danger',
      onConfirm: async () => {
        await onConfirm();
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const deleteUser = (userId: string) => {
    confirmDelete('Delete User', 'Delete this user profile? This cannot be undone.', async () => {
      await deleteDoc(doc(db, 'users', userId));
      setUsers(users.filter((user) => user.uid !== userId));
    });
  };

  const deleteResume = (resumeId: string) => {
    confirmDelete('Delete Resume', 'Delete this resume? This cannot be undone.', async () => {
      await deleteDoc(doc(db, 'resumes', resumeId));
      setResumes(resumes.filter((resume) => resume.id !== resumeId));
    });
  };

  const deleteTemplate = (templateId: string) => {
    confirmDelete('Delete Template', 'Delete this template? This cannot be undone.', async () => {
      await deleteDoc(doc(db, 'templates', templateId));
      setTemplates(templates.filter((template) => template.id !== templateId));
    });
  };

  const queryText = searchTerm.toLowerCase();
  const filteredUsers = users.filter((user) =>
    `${user.displayName || ''} ${user.email || ''}`.toLowerCase().includes(queryText),
  );
  const filteredResumes = resumes.filter((resume) =>
    `${resume.data?.name || ''} ${resume.data?.title || ''}`.toLowerCase().includes(queryText),
  );
  const filteredTemplates = templates.filter((template) =>
    `${template.name || ''} ${template.description || ''}`.toLowerCase().includes(queryText),
  );

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Shield className="text-blue-500" /> Admin Panel
            </h1>
            <p className="text-gray-400 mt-1">Manage launch users, resumes, and templates.</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => navigate('/')} className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors">
              <Home size={18} /> Home
            </button>
            <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors">
              <LayoutDashboard size={18} /> Dashboard
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard icon={<Users className="text-blue-500" />} label="Users" value={users.length} />
          <StatCard icon={<FileText className="text-purple-500" />} label="Resumes" value={resumes.length} />
          <StatCard icon={<Shield className="text-green-500" />} label="Templates" value={templates.length} />
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
          <div className="flex bg-white/5 backdrop-blur-md rounded-xl p-1 border border-white/5">
            {(['users', 'resumes', 'templates'] as AdminTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-lg capitalize transition-all ${activeTab === tab ? 'bg-orange-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            {activeTab === 'templates' && (
              <button onClick={() => setShowTemplateModal(true)} className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors whitespace-nowrap font-bold">
                <Plus size={18} /> New Template
              </button>
            )}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder={`Search ${activeTab}...`}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-orange-500 transition-all text-white placeholder-gray-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-gray-900/50 border border-gray-800 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading data...</div>
          ) : activeTab === 'users' ? (
            <AdminTable
              headers={['User', 'Role', 'Resumes', 'Actions']}
              rows={filteredUsers.map((user) => [
                <div>
                  <p className="font-medium">{user.displayName || 'Unknown user'}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>,
                <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-800 text-gray-400">{user.role || 'user'}</span>,
                <span>{user.resumesCreated || 0}</span>,
                <DeleteButton onClick={() => deleteUser(user.uid)} />,
              ])}
            />
          ) : activeTab === 'resumes' ? (
            <AdminTable
              headers={['Resume', 'User ID', 'Template', 'ATS', 'Actions']}
              rows={filteredResumes.map((resume) => [
                <div>
                  <p className="font-medium">{resume.data.name || 'Untitled Resume'}</p>
                  <p className="text-xs text-gray-500">{resume.data.title || 'No title'}</p>
                </div>,
                <span className="text-xs text-gray-500 font-mono">{resume.userId}</span>,
                <span className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-400 uppercase">{resume.templateId}</span>,
                <span>{resume.analysis?.atsScore || 0}%</span>,
                <DeleteButton onClick={() => deleteResume(resume.id)} />,
              ])}
            />
          ) : (
            <AdminTable
              headers={['Template', 'Description', 'Status', 'Actions']}
              rows={filteredTemplates.map((template) => [
                <span className="font-medium">{template.name}</span>,
                <span className="text-sm text-gray-400">{template.description}</span>,
                <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${template.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {template.isActive ? 'Active' : 'Inactive'}
                </span>,
                <DeleteButton onClick={() => deleteTemplate(template.id)} />,
              ])}
            />
          )}
        </div>
      </div>

      <AnimatePresence>
        {showTemplateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-[#111] border border-white/10 rounded-3xl p-8 w-full max-w-md">
              <h2 className="text-2xl font-bold mb-6">Add New Template</h2>
              <div className="space-y-4">
                <TextField label="Template Name" value={newTemplate.name} onChange={(value) => setNewTemplate({ ...newTemplate, name: value })} />
                <TextField label="Description" value={newTemplate.description} onChange={(value) => setNewTemplate({ ...newTemplate, description: value })} textarea />
                <TextField label="Preview URL" value={newTemplate.previewUrl} onChange={(value) => setNewTemplate({ ...newTemplate, previewUrl: value })} />
              </div>
              <div className="flex gap-4 mt-8">
                <button onClick={() => setShowTemplateModal(false)} className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors font-bold">Cancel</button>
                <button onClick={addTemplate} className="flex-1 px-4 py-3 bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors font-bold">Add Template</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type}
      />
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="bg-white/[0.02] border border-white/5 p-6 rounded-2xl">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-white/5 rounded-xl">{icon}</div>
        <div>
          <p className="text-sm text-gray-400">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </div>
    </div>
  );
}

function AdminTable({ headers, rows }: { headers: string[]; rows: React.ReactNode[][] }) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="bg-gray-900 border-b border-gray-800">
          {headers.map((header) => (
            <th key={header} className="px-6 py-4 text-sm font-semibold text-gray-400">{header}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-800">
        {rows.map((row, index) => (
          <tr key={index} className="hover:bg-gray-800/30 transition-colors">
            {row.map((cell, cellIndex) => (
              <td key={cellIndex} className="px-6 py-4">{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DeleteButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="p-2 text-gray-500 hover:text-red-500 transition-colors">
      <Trash2 size={18} />
    </button>
  );
}

function TextField({ label, value, onChange, textarea = false }: { label: string; value: string; onChange: (value: string) => void; textarea?: boolean }) {
  const className = "w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-orange-500 transition-all";

  return (
    <div>
      <label className="block text-sm font-medium text-gray-400 mb-1">{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} className={`${className} h-24 resize-none`} />
      ) : (
        <input type="text" value={value} onChange={(event) => onChange(event.target.value)} className={className} />
      )}
    </div>
  );
}
