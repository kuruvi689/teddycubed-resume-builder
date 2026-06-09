import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ExternalLink, Award, Briefcase, GraduationCap, Code } from 'lucide-react';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  content: string;
  type: 'project' | 'certification' | 'experience' | 'education';
  link?: string;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  subtitle, 
  content, 
  type,
  link 
}) => {
  const getIcon = () => {
    switch (type) {
      case 'project': return <Code className="text-blue-500" />;
      case 'certification': return <Award className="text-orange-500" />;
      case 'experience': return <Briefcase className="text-green-500" />;
      case 'education': return <GraduationCap className="text-purple-500" />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white text-gray-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-xl">
                  {getIcon()}
                </div>
                <div>
                  <h3 className="font-bold text-xl">{title}</h3>
                  {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-8">
              <div className="prose prose-sm max-w-none text-gray-600 whitespace-pre-wrap">
                {content}
              </div>
              
              {link && (
                <a 
                  href={link} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="mt-8 flex items-center justify-center gap-2 w-full py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all"
                >
                  View Resource <ExternalLink size={18} />
                </a>
              )}
            </div>
            
            <div className="p-4 bg-gray-50 text-center">
              <button 
                onClick={onClose}
                className="text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
              >
                Close Details
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
