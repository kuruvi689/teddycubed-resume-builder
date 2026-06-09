import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { LayoutDashboard, LogIn, LogOut, User } from "lucide-react";
import { auth, signInWithGoogle, logout, db, handleFirestoreError, OperationType } from "../firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { UserProfile } from "../types";

const Navbar: React.FC = () => {
  const [user] = useAuthState(auth);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loginError, setLoginError] = useState('');
  const location = useLocation();

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (doc) => {
      if (doc.exists()) {
        setProfile(doc.data() as UserProfile);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSignIn = async () => {
    setLoginError('');
    try {
      await signInWithGoogle();
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Login failed. Please try again.');
    }
  };

  const navItems = [
    { label: "Home", path: "/", icon: null },
    { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard className="w-4 h-4" />, protected: true },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-[#2A2A2A] bg-[#0A0A0A]/80 backdrop-blur-[12px]">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            className="w-10 h-10 rounded-xl bg-[#F97316] flex items-center justify-center shadow-[0_8px_32px_rgba(249,115,22,0.4)]"
          >
            <span className="text-2xl">🧸</span>
          </motion.div>
          <div className="flex flex-col">
            <span className="font-black text-xl tracking-tighter leading-none">
              Teddy<span className="text-orange-500">³</span>
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              (!item.protected || user) && (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`text-sm font-medium transition-colors hover:text-orange-500 flex items-center gap-1.5 ${
                    location.pathname === item.path ? "text-orange-500" : "text-white/70"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              )
            ))}
          </div>

          <div className="h-6 w-px bg-white/10 hidden md:block" />

          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-medium text-white/70">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ""} className="w-8 h-8 rounded-full border border-white/10" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                )}
                <span className="hidden sm:inline">{user.displayName?.split(" ")[0]}</span>
              </div>
              <Link
                to="/logout"
                className="p-2 rounded-lg hover:bg-white/5 text-white/70 hover:text-red-400 transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </Link>
            </div>
          ) : (
            <div className="relative">
              <button
                onClick={handleSignIn}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-medium text-sm flex items-center gap-2 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
              {loginError && (
                <div className="absolute right-0 top-full mt-3 w-80 rounded-xl border border-red-500/30 bg-[#161616] p-3 text-xs text-red-200 shadow-xl">
                  {loginError}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
