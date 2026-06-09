import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, deleteDoc, doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Resume, UserProfile } from '../types';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'motion/react';
import { 
  Plus, 
  FileText, 
  Trash2, 
  Edit3, 
  Sparkles, 
  Layout as LayoutIcon, 
  Clock,
  AlertCircle,
  Crown,
  Upload,
  Loader2,
  Shield,
  Home,
  LogOut,
  Lock
} from 'lucide-react';
import { importResumeFromDocx } from '../services/importService';
import Layout from '../components/Layout';
import { ConfirmModal } from '../components/ConfirmModal';

type TiltCardProps = {
  children: React.ReactNode;
  onClick: () => void | Promise<void>;
  isLocked: boolean;
};

const TiltCard: React.FC<TiltCardProps> = ({ children, onClick, isLocked }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useTransform(y, [-100, 100], [8, -8]);
  const rotateY = useTransform(x, [-100, 100], [-8, 8]);
  
  const handleMouse = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - rect.left - rect.width / 2);
    y.set(e.clientY - rect.top - rect.height / 2);
  };
  const reset = () => { x.set(0); y.set(0); };

  return (
    <motion.div 
      onClick={onClick}
      onMouseMove={handleMouse} 
      onMouseLeave={reset}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      className={`card group bg-[#161616] border border-[#2A2A2A] rounded-[24px] p-6 cursor-pointer relative overflow-hidden`}
    >
      <div className={`transition-all duration-300 ${isLocked ? 'grayscale opacity-70' : ''}`} style={{ transform: 'translateZ(20px)' }}>
        {children}
      </div>
    </motion.div>
  );
};

export default function Dashboard() {
  const [user] = useAuthState(auth);
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'info'
  });
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }

    // Fetch Profile
    const fetchProfile = async () => {
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        const isAdminEmail = user.email === 'ssivanesh544@gmail.com';
        
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          // Ensure admin role is correct
          if (isAdminEmail && data.role !== 'admin') {
            await updateDoc(docRef, { role: 'admin' });
            setProfile({ ...data, role: 'admin' });
          } else {
            setProfile(data);
          }
        } else {
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'User',
            photoURL: user.photoURL || '',
            isPremium: false,
            resumesCreated: 0,
            credits: 0,
            role: isAdminEmail ? 'admin' : 'user'
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }
    };

    fetchProfile();

    // Fetch Resumes
    const q = query(collection(db, 'resumes'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const resumeList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resume));
      setResumes(resumeList.sort((a, b) => b.updatedAt?.seconds - a.updatedAt?.seconds));
      setIsLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'resumes');
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user, navigate]);

  const createNewResume = () => {
    navigate('/editor/new');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setIsUploading(true);
    setError(null);
    try {
      const parsedData = await importResumeFromDocx(file);
      const newResumeRef = doc(collection(db, 'resumes'));
      const newResume: Resume = {
        id: newResumeRef.id,
        userId: user.uid,
        templateId: 'apex',
        data: parsedData,
        analysis: {
          atsScore: 0,
          plagScore: 0,
          suggestions: [],
          keywordRecommendations: [],
          sectionAnalysis: {}
        },
        createdAt: serverTimestamp() as any,
        updatedAt: serverTimestamp() as any
      };
      await setDoc(newResumeRef, newResume);
      
      // Update profile: increment resumesCreated
      const userRef = doc(db, 'users', user.uid);
      const newResumesCreated = (profile?.resumesCreated || 0) + 1;

      await updateDoc(userRef, {
        resumesCreated: newResumesCreated
      });

      if (profile) {
        setProfile({
          ...profile,
          resumesCreated: newResumesCreated
        });
      }

      navigate(`/editor/${newResumeRef.id}`);
    } catch (err) {
      console.error("Error uploading resume:", err);
      setError(err instanceof Error ? err.message : "Failed to parse resume. Please ensure it's a valid .docx file and try again.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const unlockResume = async (resume: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !resume) return;
    
    try {
      const confirmMessage = `Unlock "${resume.data.name || 'this resume'}" for editing? This is free for the birthday launch.`;

      setConfirmModal({
        isOpen: true,
        title: 'Unlock Resume',
        message: confirmMessage,
        type: 'warning',
        onConfirm: async () => {
          setIsSaving(true);
          try {
            // Unlock resume
            const docRef = doc(db, 'resumes', resume.id);
            await updateDoc(docRef, { isExported: false, updatedAt: serverTimestamp() });
          } catch(e) {
            console.error('Failed to unlock:', e);
            setError('Failed to unlock resume. Please try again.');
          } finally {
            setIsSaving(false);
            setConfirmModal(prev => ({...prev, isOpen: false}));
          }
        }
      });
    } catch (err) {
      console.error('Failed to unlock resume:', err);
      setError('Failed to open unlock dialog. Please try again.');
    }
  };

  const deleteResume = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmModal({
      isOpen: true,
      title: 'Delete Resume',
      message: 'Are you sure you want to delete this resume? This action cannot be undone.',
      type: 'danger',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'resumes', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `resumes/${id}`);
        }
      }
    });
  };

  if (isLoading) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">Loading...</div>;

  return (
    <Layout>
      <div className="space-y-12">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black tracking-tight mb-2">Welcome back, {profile?.displayName}</h1>
            <p className="text-gray-400">Manage your professional resumes and AI insights.</p>
          </div>
          <div className="flex items-center gap-4">
            <input 
              type="file" 
              accept=".docx" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleUpload}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-6 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-lg hover:bg-white/10 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="animate-spin" size={24} /> : <Upload size={24} />}
              {isUploading ? 'Parsing...' : 'Upload DOCX'}
            </button>
            <button 
              onClick={createNewResume}
              className="px-8 py-4 bg-gradient-to-r from-orange-500 to-red-600 rounded-[1.25rem] font-bold text-lg shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:shadow-[0_0_30px_rgba(249,115,22,0.5)] transition-all flex items-center justify-center gap-3 active:scale-95"
            >
              <Plus size={24} /> New Resume
            </button>
          </div>
        </header>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-orange-500/10 border border-orange-500/50 p-4 rounded-xl flex items-center justify-between text-orange-200"
          >
            <div className="flex items-center gap-3">
              <AlertCircle size={20} />
              <p className="text-sm font-medium">{error}</p>
            </div>
          </motion.div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/[0.02] backdrop-blur-md p-6 rounded-[2rem] border border-white/5 flex items-center gap-4 hover:border-white/20 transition-colors">
            <div className="p-3 bg-blue-500/20 text-blue-400 rounded-2xl shadow-[0_0_15px_rgba(59,130,246,0.2)]"><FileText size={24} /></div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Resumes</p>
              <p className="text-2xl font-black">{resumes.length} / ∞</p>
            </div>
          </div>
          <div className="bg-white/[0.02] backdrop-blur-md p-6 rounded-[2rem] border border-white/5 flex items-center gap-4 hover:border-white/20 transition-colors">
            <div className="p-3 bg-orange-500/20 text-orange-400 rounded-2xl shadow-[0_0_15px_rgba(249,115,22,0.2)]"><Sparkles size={24} /></div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Daily AI Imports</p>
              <p className="text-2xl font-black">300</p>
            </div>
          </div>
          <div className="bg-white/[0.02] backdrop-blur-md p-6 rounded-[2rem] border border-white/5 flex items-center gap-4 hover:border-white/20 transition-colors">
            <div className="p-3 bg-purple-500/20 text-purple-400 rounded-2xl shadow-[0_0_15px_rgba(168,85,247,0.2)]"><Crown size={24} /></div>
            <div className="flex-1">
              <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Launch Access</p>
              <p className="text-2xl font-black">Free</p>
            </div>
          </div>
        </div>

        {/* Resume Grid */}
        <section>
          <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
            <LayoutIcon className="text-orange-500" /> Your Resumes
          </h2>

          {resumes.length === 0 ? (
            <div className="bg-white/5 border-2 border-dashed border-white/10 rounded-3xl p-20 text-center">
              <div className="p-6 bg-white/5 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
                <FileText size={40} className="text-gray-500" />
              </div>
              <h3 className="text-xl font-bold mb-2">No resumes yet</h3>
              <p className="text-gray-400 mb-8 max-w-sm mx-auto">Create your first professional resume using our AI-powered templates.</p>
              <button 
                onClick={createNewResume}
                className="px-6 py-3 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-all"
              >
                Get Started
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {resumes.map((resume) => (
                  <TiltCard
                    key={resume.id}
                    onClick={() => navigate(`/editor/${resume.id}`)}
                    isLocked={!!resume.isExported}
                  >
                    {resume.isExported && (
                      <div className="absolute top-0 left-0 right-0 bottom-0 z-20 flex items-center justify-center bg-[#0A0A0A]/40 backdrop-blur-[2px] rounded-xl pointer-events-none">
                        <motion.div 
                          initial={{ scale: 0, y: -20 }}
                          animate={{ scale: 1, y: 0 }}
                          transition={{ type: 'spring', bounce: 0.5 }}
                          className="p-4 bg-[#161616] border border-[#2A2A2A] text-white rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
                        >
                          <Lock size={24} />
                        </motion.div>
                      </div>
                    )}
                    <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-all z-30">
                      <button 
                        onClick={(e) => deleteResume(resume.id, e)}
                        className="p-2 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="flex items-start gap-4 mb-6 relative z-10">
                      <div className="p-4 bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20 rounded-2xl group-hover:scale-110 transition-transform group-hover:bg-[#F97316]/20">
                        <FileText size={32} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-bold truncate pr-8 text-white">{resume.data.name || 'Untitled Resume'}</h3>
                        <p className="text-sm text-[#A3A3A3] truncate">{resume.data.title || 'No Title'}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-6 border-t border-[#2A2A2A] relative z-10">
                      <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                        <Clock size={14} />
                        <span>{resume.updatedAt?.toDate()?.toLocaleDateString() || 'Just now'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">ATS</span>
                        <span className={`text-lg font-black ${resume.analysis?.atsScore && resume.analysis.atsScore > 80 ? 'text-green-400' : 'text-[#F97316]'}`}>
                          {resume.analysis?.atsScore || 0}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex gap-2 relative z-30">
                      <button 
                        onClick={(e) => resume.isExported ? unlockResume(resume, e) : navigate(`/editor/${resume.id}`)}
                        disabled={isSaving}
                        className={`flex-1 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${resume.isExported ? 'bg-[#F97316] text-[#FFFFFF] hover:bg-[#F97316]/90' : 'bg-[#2A2A2A] text-white hover:bg-[#A3A3A3]/20'}`}
                      >
                        {isSaving ? <Loader2 className="animate-spin" size={16} /> : (resume.isExported ? <Lock size={16} /> : <Edit3 size={16} />)}
                        {resume.isExported ? 'Unlock' : 'Edit'}
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); navigate(`/editor/${resume.id}?tab=preview`); }}
                        className="flex-1 py-2 bg-[#F97316]/10 hover:bg-[#F97316]/20 text-[#F97316] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
                      >
                        <Sparkles size={16} /> AI Insights
                      </button>
                    </div>
                  </TiltCard>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="pt-20 pb-10 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-gray-500 text-sm">© 2026 Teddy³ Resume Builder. All rights reserved.</p>
          <div className="flex items-center gap-6">
            {profile?.role === 'admin' && (
              <button 
                onClick={() => navigate('/admin')}
                className="text-xs font-bold uppercase tracking-widest text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-2"
              >
                <Shield size={14} /> Admin Panel
              </button>
            )}
            <button 
              onClick={() => auth.signOut()}
              className="text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-colors"
            >
              Sign Out
            </button>
          </div>
        </footer>
      </div>

      <ConfirmModal 
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type}
      />
    </Layout>
  );
}
