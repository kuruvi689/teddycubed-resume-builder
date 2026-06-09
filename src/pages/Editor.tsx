import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { ResumeData, Resume, AIAnalysis, UserProfile } from '../types';
import { analyzeResume } from '../services/groqService';
import { ApexTemplate } from '../components/templates/ApexTemplate';
import { HorizonTemplate } from '../components/templates/HorizonTemplate';
import { VaultTemplate } from '../components/templates/VaultTemplate';
import { PrismTemplate } from '../components/templates/PrismTemplate';
import { CanvasTemplate } from '../components/templates/CanvasTemplate';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { 
  Save, 
  Eye, 
  Edit3, 
  Sparkles, 
  Download, 
  ChevronLeft, 
  Plus, 
  Trash2, 
  Layout,
  AlertCircle,
  CheckCircle2,
  FileText,
  Upload,
  Loader2,
  Home,
  Shield,
  Layers,
  Lock as LockIcon,
  LogOut,
  GripVertical
} from 'lucide-react';
import { exportToPDF, exportToDOCX } from '../services/exportService';
import { importResumeFromDocx } from '../services/importService';

const INITIAL_DATA: ResumeData = {
  name: '',
  title: '',
  phone: '',
  email: '',
  address: '',
  linkedin: '',
  github: '',
  about: '',
  education: [],
  experience: [],
  technical_skills: '',
  soft_skills: '',
  languages: '',
  projects: [],
  certifications: [],
  awards: [],
  activities: '',
  customSections: [],
  declaration: 'I hereby declare that all the information provided above is true to the best of my knowledge and belief.'
};

const TEMPLATES = [
  { id: 'apex', name: 'Apex', component: ApexTemplate, description: 'Consulting & Big 4' },
  { id: 'horizon', name: 'Horizon', component: HorizonTemplate, description: 'Tech & Product' },
  { id: 'vault', name: 'Vault', component: VaultTemplate, description: 'Finance & Banking' },
  { id: 'prism', name: 'Prism', component: PrismTemplate, description: 'IT & Entry Level' },
  { id: 'canvas', name: 'Canvas', component: CanvasTemplate, description: 'Creative & Marketing' }
];

import { PreviewModal } from '../components/PreviewModal';
import { ConfirmModal } from '../components/ConfirmModal';

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user] = useAuthState(auth);
  const [resume, setResume] = useState<Resume | null>(null);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview' | 'ai'>('edit');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<{
    title: string;
    subtitle?: string;
    content: string;
    type: 'project' | 'certification' | 'experience' | 'education';
    link?: string;
  } | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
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
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!resume || id === 'new') return;

    const timer = setTimeout(() => {
      saveResume();
    }, 3000); // Autosave after 3 seconds of inactivity

    return () => clearTimeout(timer);
  }, [resume?.data, resume?.templateId]);

  useEffect(() => {
    if (!user) return;

    const fetchResume = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setProfile(userDoc.data() as UserProfile);
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
      }

      if (!id || id === 'new') {
        const newResume: Resume = {
          id: crypto.randomUUID(),
          userId: user.uid,
          data: INITIAL_DATA,
          templateId: 'apex',
          createdAt: serverTimestamp() as any,
          updatedAt: serverTimestamp() as any
        };
        setResume(newResume);
        return;
      }

      try {
        const docRef = doc(db, 'resumes', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as Resume;
          if (data.userId !== user.uid) {
            navigate('/dashboard');
            return;
          }
          // Merge with INITIAL_DATA to ensure all fields exist
          setResume({
            ...data,
            data: { ...INITIAL_DATA, ...data.data }
          });
          if (data.analysis) setAnalysis(data.analysis);
        } else {
          navigate('/dashboard');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `resumes/${id}`);
      }
    };

    fetchResume();
  }, [id, user, navigate]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !resume) return;

    setIsImporting(true);
    setError(null);
    try {
      const parsedData = await importResumeFromDocx(file);
      setResume({
        ...resume,
        data: parsedData,
        updatedAt: serverTimestamp() as any
      });
    } catch (err) {
      console.error("Error importing resume:", err);
      setError(err instanceof Error ? err.message : "Failed to parse resume. Please ensure it's a valid .docx file and try again.");
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDataChange = (newData: Partial<ResumeData>) => {
    if (!resume) return;
    if (resume.isExported) {
      setError('This resume is locked after export. Please unlock it to continue editing.');
      return;
    }
    setResume({
      ...resume,
      data: { ...resume.data, ...newData },
      updatedAt: new Date()
    });
  };

  const saveResume = async () => {
    if (!user || !resume) return;
    setIsSaving(true);
    setError(null);
    try {
      const docRef = doc(db, 'resumes', resume.id);
      await setDoc(docRef, {
        ...resume,
        updatedAt: serverTimestamp()
      }, { merge: true });

      setLastSaved(new Date());

      if (id === 'new') {
        // Update profile: increment resumesCreated
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);
        const userData = userDoc.data() as UserProfile;
        
        await updateDoc(userRef, {
          resumesCreated: (userData?.resumesCreated || 0) + 1
        });

        navigate(`/editor/${resume.id}`, { replace: true });
      }
    } catch (err) {
      setError('Failed to save resume. Please try again.');
      handleFirestoreError(err, OperationType.WRITE, `resumes/${resume.id}`);
    } finally {
      setIsSaving(false);
    }
  };

  const runAIAnalysis = async () => {
    if (!resume) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeResume(resume.data);
      setAnalysis(result);
      setResume(prev => prev ? { ...prev, analysis: result } : null);

      try {
        const docRef = doc(db, 'resumes', resume.id);
        await updateDoc(docRef, { analysis: result, updatedAt: serverTimestamp() });
      } catch (saveError) {
        console.warn('AI analysis completed but could not be saved:', saveError);
        setError('AI analysis completed, but it could not be saved automatically. Please click Save or refresh your session.');
      }
    } catch (err) {
      console.error('AI analysis failed:', err);
      setError(err instanceof Error ? err.message : 'AI Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const unlockResume = async () => {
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
          setError(null);

          // Unlock resume (FREE)
          const docRef = doc(db, 'resumes', resume.id);
          await updateDoc(docRef, { isExported: false, updatedAt: serverTimestamp() });
          
          setResume({ ...resume, isExported: false });
          setError(null);
          setIsSaving(false);
        }
      });
    } catch (err) {
      setError('Failed to unlock resume. Please try again.');
    }
  };

  const handleExport = async (format: 'pdf' | 'docx') => {
    if (!resume || !user) return;
    setIsExportMenuOpen(false);
    if (analysis && analysis.plagScore > 60) {
      setError('Download blocked: Plagiarism score is too high (>60%). Please revise your content.');
      return;
    }

    try {
      setIsSaving(true);

      if (format === 'pdf') {
        await exportToPDF('resume-preview', `${resume.data.name || 'Resume'}.pdf`);
      } else {
        await exportToDOCX(resume.data, `${resume.data.name || 'Resume'}.docx`);
      }

      user.getIdToken()
        .then((token) => fetch('/api/resume/record-export', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }))
        .catch(() => undefined);

      // Lock resume after export
      if (!resume.isExported) {
        const docRef = doc(db, 'resumes', resume.id);
        await updateDoc(docRef, { isExported: true, updatedAt: serverTimestamp() });
        setResume({ ...resume, isExported: true });
      }
    } catch (err) {
      console.error('Export failed:', err);
      setError(err instanceof Error ? err.message : `Failed to export as ${format.toUpperCase()}.`);
    } finally {
      setIsSaving(false);
    }
  };

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'experience':
        return (
          <section className="space-y-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <h2 className="text-xl font-bold">Experience</h2>
              <button 
                onClick={() => handleDataChange({ 
                  experience: [...resume.data.experience, { title: '', company: '', duration: '', bullets: '' }] 
                })}
                className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
              >
                <Plus size={20} />
              </button>
            </div>
            <div className="space-y-8">
              {resume.data.experience?.map((exp, idx) => (
                <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                  <button 
                    onClick={() => {
                      const newExp = [...(resume.data.experience || [])];
                      newExp.splice(idx, 1);
                      handleDataChange({ experience: newExp });
                    }}
                    className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="Job Title"
                      value={exp.title || ''}
                      onChange={e => {
                        const newExp = [...(resume.data.experience || [])];
                        newExp[idx].title = e.target.value;
                        handleDataChange({ experience: newExp });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Company"
                      value={exp.company || ''}
                      onChange={e => {
                        const newExp = [...(resume.data.experience || [])];
                        newExp[idx].company = e.target.value;
                        handleDataChange({ experience: newExp });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Duration (e.g. Jan 2020 - Present)"
                      value={exp.duration || ''}
                      onChange={e => {
                        const newExp = [...(resume.data.experience || [])];
                        newExp[idx].duration = e.target.value;
                        handleDataChange({ experience: newExp });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                  </div>
                  <textarea 
                    placeholder="Responsibilities (one per line)"
                    value={exp.bullets || ''}
                    onChange={e => {
                      const newExp = [...(resume.data.experience || [])];
                      newExp[idx].bullets = e.target.value;
                      handleDataChange({ experience: newExp });
                    }}
                    rows={4}
                    className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500 resize-none"
                  />
                </div>
              ))}
            </div>
          </section>
        );
      case 'education':
        return (
          <section className="space-y-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <h2 className="text-xl font-bold">Education</h2>
              <button 
                onClick={() => handleDataChange({ 
                  education: [...resume.data.education, { degree: '', institution: '', year: '', grade: '' }] 
                })}
                className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
              >
                <Plus size={20} />
              </button>
            </div>
            <div className="space-y-6">
              {resume.data.education?.map((edu, idx) => (
                <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                  <button 
                    onClick={() => {
                      const newEdu = [...(resume.data.education || [])];
                      newEdu.splice(idx, 1);
                      handleDataChange({ education: newEdu });
                    }}
                    className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="Degree"
                      value={edu.degree || ''}
                      onChange={e => {
                        const newEdu = [...(resume.data.education || [])];
                        newEdu[idx].degree = e.target.value;
                        handleDataChange({ education: newEdu });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Institution"
                      value={edu.institution || ''}
                      onChange={e => {
                        const newEdu = [...(resume.data.education || [])];
                        newEdu[idx].institution = e.target.value;
                        handleDataChange({ education: newEdu });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Year"
                      value={edu.year || ''}
                      onChange={e => {
                        const newEdu = [...(resume.data.education || [])];
                        newEdu[idx].year = e.target.value;
                        handleDataChange({ education: newEdu });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Grade / CGPA"
                      value={edu.grade || ''}
                      onChange={e => {
                        const newEdu = [...(resume.data.education || [])];
                        newEdu[idx].grade = e.target.value;
                        handleDataChange({ education: newEdu });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      case 'projects':
        return (
          <section className="space-y-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <h2 className="text-xl font-bold">Projects</h2>
              <button 
                onClick={() => handleDataChange({ 
                  projects: [...resume.data.projects, { name: '', tech: '', description: '' }] 
                })}
                className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
              >
                <Plus size={20} />
              </button>
            </div>
            <div className="space-y-6">
              {resume.data.projects?.map((proj, idx) => (
                <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                  <button 
                    onClick={() => {
                      const newProj = [...(resume.data.projects || [])];
                      newProj.splice(idx, 1);
                      handleDataChange({ projects: newProj });
                    }}
                    className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="Project Name"
                      value={proj.name || ''}
                      onChange={e => {
                        const newProj = [...(resume.data.projects || [])];
                        newProj[idx].name = e.target.value;
                        handleDataChange({ projects: newProj });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Tech Stack"
                      value={proj.tech || ''}
                      onChange={e => {
                        const newProj = [...(resume.data.projects || [])];
                        newProj[idx].tech = e.target.value;
                        handleDataChange({ projects: newProj });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                  </div>
                  <textarea 
                    placeholder="Description"
                    value={proj.description || ''}
                    onChange={e => {
                      const newProj = [...(resume.data.projects || [])];
                      newProj[idx].description = e.target.value;
                      handleDataChange({ projects: newProj });
                    }}
                    rows={2}
                    className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500 resize-none"
                  />
                </div>
              ))}
            </div>
          </section>
        );
      case 'certifications':
        return (
          <section className="space-y-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <h2 className="text-xl font-bold">Certifications</h2>
              <button 
                onClick={() => handleDataChange({ 
                  certifications: [...resume.data.certifications, { name: '', issuer: '', description: '' }] 
                })}
                className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
              >
                <Plus size={20} />
              </button>
            </div>
            <div className="space-y-6">
              {resume.data.certifications?.map((cert, idx) => (
                <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                  <button 
                    onClick={() => {
                      const newCert = [...(resume.data.certifications || [])];
                      newCert.splice(idx, 1);
                      handleDataChange({ certifications: newCert });
                    }}
                    className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="Certification Name"
                      value={cert.name || ''}
                      onChange={e => {
                        const newCert = [...(resume.data.certifications || [])];
                        newCert[idx].name = e.target.value;
                        handleDataChange({ certifications: newCert });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Issuer"
                      value={cert.issuer || ''}
                      onChange={e => {
                        const newCert = [...(resume.data.certifications || [])];
                        newCert[idx].issuer = e.target.value;
                        handleDataChange({ certifications: newCert });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                  </div>
                  <textarea 
                    placeholder="Description"
                    value={cert.description || ''}
                    onChange={e => {
                      const newCert = [...(resume.data.certifications || [])];
                      newCert[idx].description = e.target.value;
                      handleDataChange({ certifications: newCert });
                    }}
                    rows={2}
                    className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500 resize-none"
                  />
                </div>
              ))}
            </div>
          </section>
        );
      case 'awards':
        return (
          <section className="space-y-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <h2 className="text-xl font-bold">Awards</h2>
              <button 
                onClick={() => handleDataChange({ 
                  awards: [...resume.data.awards, { name: '', organization: '', date: '' }] 
                })}
                className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
              >
                <Plus size={20} />
              </button>
            </div>
            <div className="space-y-6">
              {resume.data.awards?.map((award, idx) => (
                <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                  <button 
                    onClick={() => {
                      const newAwards = [...(resume.data.awards || [])];
                      newAwards.splice(idx, 1);
                      handleDataChange({ awards: newAwards });
                    }}
                    className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="Award Name"
                      value={award.name || ''}
                      onChange={e => {
                        const newAwards = [...(resume.data.awards || [])];
                        newAwards[idx].name = e.target.value;
                        handleDataChange({ awards: newAwards });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Issuing Organization"
                      value={award.organization || ''}
                      onChange={e => {
                        const newAwards = [...(resume.data.awards || [])];
                        newAwards[idx].organization = e.target.value;
                        handleDataChange({ awards: newAwards });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                    <input 
                      placeholder="Date Received"
                      value={award.date || ''}
                      onChange={e => {
                        const newAwards = [...(resume.data.awards || [])];
                        newAwards[idx].date = e.target.value;
                        handleDataChange({ awards: newAwards });
                      }}
                      className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      default:
        return null;
    }
  };

  if (!resume) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">Loading...</div>;

  const SelectedTemplate = TEMPLATES.find(t => t.id === resume.templateId)?.component || ApexTemplate;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <div
        id="resume-export-target"
        className="fixed left-0 top-0 w-[794px] bg-white text-black pointer-events-none -translate-x-[140vw]"
        aria-hidden="true"
      >
        <SelectedTemplate data={resume.data} />
      </div>

      {/* Top Bar */}
      <header className="min-h-16 border-b border-white/10 bg-black/80 backdrop-blur-md flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 sm:px-6 py-3 sticky top-0 z-50">
        <div className="flex items-center gap-3 w-full lg:w-auto min-w-0">
          <button onClick={() => navigate('/')} className="shrink-0 p-2 hover:bg-white/10 rounded-full transition-colors" title="Home">
            <Home size={20} />
          </button>
          <button onClick={() => navigate('/dashboard')} className="shrink-0 p-2 hover:bg-white/10 rounded-full transition-colors" title="Back to Dashboard">
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-base sm:text-lg font-bold truncate min-w-0">{resume.data.name || 'Untitled Resume'}</h1>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="grid grid-cols-3 sm:flex bg-white/5 rounded-lg p-1 w-full sm:w-auto lg:mr-1">
            <button 
              onClick={() => setActiveTab('edit')}
              className={`px-2 sm:px-4 py-2 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-1.5 sm:gap-2 ${activeTab === 'edit' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Edit3 size={16} /> Edit
            </button>
            <button 
              onClick={() => setActiveTab('preview')}
              className={`px-2 sm:px-4 py-2 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-1.5 sm:gap-2 ${activeTab === 'preview' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Eye size={16} /> Preview
            </button>
            <button 
              onClick={() => setActiveTab('ai')}
              className={`px-2 sm:px-4 py-2 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-1.5 sm:gap-2 ${activeTab === 'ai' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Sparkles size={16} /> <span className="hidden min-[380px]:inline">AI</span><span className="hidden sm:inline"> Analysis</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <input 
              type="file" 
              accept=".docx" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImport}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="px-3 sm:px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isImporting ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
              <span>{isImporting ? 'Importing...' : 'Import'}</span>
            </button>
            <button 
              onClick={saveResume}
              disabled={isSaving || resume.isExported}
              className="px-3 sm:px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Save size={18} className={isSaving ? 'animate-spin' : ''} />
              {isSaving ? 'Saving...' : 'Save'}
            </button>
            {resume.isExported && (
              <button 
                onClick={unlockResume}
                disabled={isSaving}
                className="col-span-2 sm:col-span-1 px-3 sm:px-4 py-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-500 border border-orange-500/50 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <LockIcon size={18} /> Unlock to Edit
              </button>
            )}
            {lastSaved && (
              <span className="text-xs text-gray-500 hidden md:block">
                Last saved: {lastSaved.toLocaleTimeString()}
              </span>
            )}
            <div className="hidden md:flex items-center gap-3 ml-2 border-l border-white/10 pl-4">
              <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 text-xs font-bold text-orange-400">
                Free launch
              </div>
              <button 
                onClick={() => auth.signOut()}
                className="p-2 bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-500 rounded-lg transition-all"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setIsExportMenuOpen(open => !open)}
              aria-expanded={isExportMenuOpen}
              aria-haspopup="menu"
              className="px-4 py-2 bg-[#F97316] hover:bg-[#F97316]/90 text-[#FFFFFF] rounded-lg text-sm font-bold flex items-center gap-2 transition-all"
            >
              <Download size={18} /> Export
            </button>
            {isExportMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-[#161616] border border-[#2A2A2A] rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-hidden z-50" role="menu">
                <button onClick={() => handleExport('pdf')} className="w-full text-left px-4 py-3 hover:bg-white/5 flex items-center gap-3 border-b border-white/5" role="menuitem">
                  <FileText size={16} className="text-red-400" /> PDF Document
                </button>
                <button onClick={() => handleExport('docx')} className="w-full text-left px-4 py-3 hover:bg-white/5 flex items-center gap-3" role="menuitem">
                  <FileText size={16} className="text-blue-400" /> Word Document
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="lg:hidden grid grid-cols-2 gap-2 border-b border-white/10 bg-[#0a0a0a]/95 px-4 py-3">
        <button
          type="button"
          onClick={() => handleExport('pdf')}
          className="h-11 rounded-lg bg-[#F97316] text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
        >
          <FileText size={17} className="text-red-100" /> Export PDF
        </button>
        <button
          type="button"
          onClick={() => handleExport('docx')}
          className="h-11 rounded-lg bg-white/10 text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
        >
          <FileText size={17} className="text-blue-200" /> Export Word
        </button>
      </div>

      <main className="flex-1 flex overflow-hidden relative">
        {/* Lock Overlay */}
        {resume.isExported && activeTab === 'edit' && (
          <div className="absolute inset-0 z-40 bg-[rgba(0,0,0,0.7)] backdrop-blur-[8px] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, y: -40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0.5 }}
              className="bg-[#161616] border border-[#2A2A2A] p-8 rounded-3xl max-w-md w-full text-center space-y-6 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
            >
              <motion.div 
                initial={{ scale: 0, y: -20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: 'spring', bounce: 0.7, delay: 0.1 }}
                className="w-20 h-20 bg-[#F97316]/20 text-[#F97316] rounded-full flex items-center justify-center mx-auto"
              >
                <LockIcon size={40} />
              </motion.div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">Resume Locked</h2>
                <p className="text-[#A3A3A3]">This resume has been exported and is now read-only. Unlocking is free during the launch.</p>
              </div>
              <button 
                onClick={unlockResume}
                disabled={isSaving}
                className="relative isolate w-full py-4 bg-[#F97316] hover:bg-[#F97316]/90 text-[#FFFFFF] rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 group"
              >
                <span className="absolute inset-0 bg-[#F97316] rounded-2xl animate-ping opacity-20 -z-10 group-hover:opacity-40"></span>
                {isSaving ? <Loader2 className="animate-spin" size={24} /> : <Sparkles size={24} />}
                Unlock Free
              </button>
              <button 
                onClick={() => setActiveTab('preview')}
                className="w-full py-4 bg-[#2A2A2A] hover:bg-[#A3A3A3]/20 rounded-2xl font-bold transition-all text-[#FFFFFF]"
              >
                View Preview
              </button>
            </motion.div>
          </div>
        )}

        {/* Left Panel: Form */}
        <div className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar ${activeTab !== 'edit' ? 'hidden lg:block' : ''} ${resume.isExported ? 'pointer-events-none grayscale opacity-70 blur-[2px]' : ''}`}>
          <div className="max-w-3xl mx-auto space-y-12">
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl flex items-start gap-3 text-red-200">
                <AlertCircle className="shrink-0" size={20} />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Template Picker */}
            <section>
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Layout className="text-orange-500" /> Template Style
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {TEMPLATES.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setResume({ ...resume, templateId: t.id })}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${resume.templateId === t.id ? 'border-orange-500 bg-orange-500/10' : 'border-white/10 hover:border-white/30 bg-white/5'}`}
                  >
                    <p className="font-bold text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400 mt-1">{t.description}</p>
                  </button>
                ))}
              </div>
            </section>

            {/* Personal Info */}
            <section className="space-y-6">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Personal Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Full Name *</label>
                  <input 
                    type="text" 
                    value={resume.data.name || ''}
                    onChange={e => handleDataChange({ name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Professional Title</label>
                  <input 
                    type="text" 
                    value={resume.data.title || ''}
                    onChange={e => handleDataChange({ title: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                    placeholder="Software Engineer"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Email</label>
                  <input 
                    type="email" 
                    value={resume.data.email || ''}
                    onChange={e => handleDataChange({ email: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Phone</label>
                  <input 
                    type="text" 
                    value={resume.data.phone || ''}
                    onChange={e => handleDataChange({ phone: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-sm font-medium text-gray-400">Address / Location</label>
                  <input 
                    type="text" 
                    value={resume.data.address || ''}
                    onChange={e => handleDataChange({ address: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">LinkedIn URL</label>
                  <input 
                    type="text" 
                    value={resume.data.linkedin || ''}
                    onChange={e => handleDataChange({ linkedin: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">GitHub / Portfolio</label>
                  <input 
                    type="text" 
                    value={resume.data.github || ''}
                    onChange={e => handleDataChange({ github: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
              </div>
            </section>

            {/* About */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Professional Summary</h2>
              <textarea 
                value={resume.data.about || ''}
                onChange={e => handleDataChange({ about: e.target.value })}
                rows={4}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:border-orange-500 outline-none transition-all resize-none"
                placeholder="Write a 2-3 sentence summary of your career and goals..."
              />
            </section>

            {/* Skills */}
            <section className="space-y-6">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Skills & Languages</h2>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Technical Skills (comma separated)</label>
                  <textarea 
                    value={resume.data.technical_skills || ''}
                    onChange={e => handleDataChange({ technical_skills: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all resize-none"
                    placeholder="Python, React, SQL, etc."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Soft Skills (comma separated)</label>
                  <textarea 
                    value={resume.data.soft_skills || ''}
                    onChange={e => handleDataChange({ soft_skills: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all resize-none"
                    placeholder="Leadership, Communication, etc."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Languages (comma separated)</label>
                  <input 
                    type="text"
                    value={resume.data.languages || ''}
                    onChange={e => handleDataChange({ languages: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                    placeholder="English, Tamil, etc."
                  />
                </div>
              </div>
            </section>

            {/* Reorderable Sections */}
            <Reorder.Group 
              axis="y" 
              values={resume.data.sectionOrder || ['experience', 'education', 'projects', 'certifications', 'awards']} 
              onReorder={(newOrder) => handleDataChange({ sectionOrder: newOrder })}
              className="space-y-12"
            >
              {(resume.data.sectionOrder || ['experience', 'education', 'projects', 'certifications', 'awards']).map((sectionId) => (
                <Reorder.Item key={sectionId} value={sectionId} className="relative bg-[#0a0a0a]">
                  <div className="absolute -left-8 top-2 cursor-grab active:cursor-grabbing p-1 hover:bg-white/10 rounded text-gray-500 hover:text-white transition-colors">
                    <GripVertical size={20} />
                  </div>
                  {renderSection(sectionId)}
                </Reorder.Item>
              ))}
            </Reorder.Group>

            {/* Custom Sections */}
            <section className="space-y-6">
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Layers className="text-orange-500" size={20} /> Custom Sections
                </h2>
                <button 
                  onClick={() => handleDataChange({ 
                    customSections: [...(resume.data.customSections || []), { title: '', content: '' }] 
                  })}
                  className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="space-y-6">
                {resume.data.customSections?.map((section, idx) => (
                  <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                    <button 
                      onClick={() => {
                        const newSections = [...(resume.data.customSections || [])];
                        newSections.splice(idx, 1);
                        handleDataChange({ customSections: newSections });
                      }}
                      className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-400">Section Title</label>
                        <input 
                          placeholder="e.g. Volunteer Experience, Publications, Awards"
                          value={section.title || ''}
                          onChange={e => {
                            const newSections = [...(resume.data.customSections || [])];
                            newSections[idx].title = e.target.value;
                            handleDataChange({ customSections: newSections });
                          }}
                          className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-400">Content (one per line)</label>
                        <textarea 
                          placeholder="List your items here..."
                          value={section.content || ''}
                          onChange={e => {
                            const newSections = [...(resume.data.customSections || [])];
                            newSections[idx].content = e.target.value;
                            handleDataChange({ customSections: newSections });
                          }}
                          rows={4}
                          className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500 resize-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Activities */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Activities & Achievements</h2>
              <textarea 
                value={resume.data.activities || ''}
                onChange={e => handleDataChange({ activities: e.target.value })}
                rows={4}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:border-orange-500 outline-none transition-all resize-none"
                placeholder="List your achievements (one per line)..."
              />
            </section>

            {/* Declaration */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Declaration</h2>
              <textarea 
                value={resume.data.declaration || ''}
                onChange={e => handleDataChange({ declaration: e.target.value })}
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:border-orange-500 outline-none transition-all resize-none"
                placeholder="I hereby declare that..."
              />
            </section>
          </div>
        </div>

        {/* Right Panel: Preview / AI */}
        <div className={`flex-1 bg-[#111111] overflow-y-auto p-8 custom-scrollbar ${activeTab === 'edit' ? 'hidden lg:block' : ''}`}>
          <AnimatePresence mode="wait">
            {activeTab === 'ai' ? (
              <motion.div 
                key="ai"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="max-w-3xl mx-auto space-y-8"
              >
                <div className="bg-gradient-to-br from-orange-500 to-red-600 p-8 rounded-2xl shadow-2xl relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-2xl font-bold mb-2">AI Resume Intelligence</h2>
                    <p className="opacity-90 mb-6">Get real-time ATS scoring and professional feedback powered by Groq AI.</p>
                    <button 
                      onClick={runAIAnalysis}
                      disabled={isAnalyzing}
                      className="px-6 py-3 bg-white text-orange-600 font-bold rounded-xl hover:bg-gray-100 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      <Sparkles size={20} className={isAnalyzing ? 'animate-spin' : ''} />
                      {isAnalyzing ? 'Analyzing...' : 'Run New Analysis'}
                    </button>
                  </div>
                  <Sparkles className="absolute -right-8 -bottom-8 text-white/10" size={200} />
                </div>

                {analysis && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white/5 p-6 rounded-2xl border border-white/10 text-center">
                      <p className="text-gray-400 text-sm mb-2">ATS Compatibility Score</p>
                      <p className={`text-5xl font-black ${analysis.atsScore > 80 ? 'text-green-400' : analysis.atsScore > 50 ? 'text-orange-400' : 'text-red-400'}`}>
                        {analysis.atsScore}%
                      </p>
                    </div>
                    <div className="bg-white/5 p-6 rounded-2xl border border-white/10 text-center">
                      <p className="text-gray-400 text-sm mb-2">Plagiarism Score</p>
                      <p className={`text-5xl font-black ${analysis.plagScore < 20 ? 'text-green-400' : analysis.plagScore < 60 ? 'text-orange-400' : 'text-red-400'}`}>
                        {analysis.plagScore}%
                      </p>
                      {analysis.plagScore > 60 && <p className="text-xs text-red-400 mt-2">Download blocked: Too high!</p>}
                    </div>

                    <div className="md:col-span-2 bg-white/5 p-6 rounded-2xl border border-white/10">
                      <h3 className="font-bold mb-4 flex items-center gap-2"><CheckCircle2 className="text-green-400" size={18} /> Key Suggestions</h3>
                      <ul className="space-y-3">
                        {analysis.suggestions?.map((s, i) => (
                          <li key={i} className="text-sm text-gray-300 flex gap-3">
                            <span className="text-orange-500">•</span> {s}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="md:col-span-2 bg-white/5 p-6 rounded-2xl border border-white/10">
                      <h3 className="font-bold mb-4 flex items-center gap-2"><Sparkles className="text-orange-400" size={18} /> Recommended Keywords</h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.keywordRecommendations?.map((k, i) => (
                          <span key={i} className="px-3 py-1 bg-white/10 rounded-full text-xs font-medium text-gray-300">
                            {k}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div 
                key="preview"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="flex justify-center"
              >
                <div className="origin-top transform scale-[0.6] sm:scale-[0.8] md:scale-100 transition-transform">
                  <SelectedTemplate 
                    data={resume.data} 
                    onItemClick={(item) => setPreviewItem(item)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <PreviewModal 
        isOpen={!!previewItem}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || ''}
        subtitle={previewItem?.subtitle}
        content={previewItem?.content || ''}
        type={previewItem?.type || 'project'}
        link={previewItem?.link}
      />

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
