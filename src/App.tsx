/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "./lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Toaster } from "sonner";
import { handleFirestoreError, OperationType } from "./lib/firestore-errors";

// Components (to be created)
import Dashboard from "./components/Dashboard";
import Login from "./components/Login";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Ensure user document exists
        const userRef = doc(db, "users", user.uid);
        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (error) {
          handleFirestoreError(auth, error, OperationType.GET, `users/${user.uid}`);
        }
        
        if (userSnap && !userSnap.exists()) {
          try {
            await setDoc(userRef, {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName || user.email?.split("@")[0],
              credits: 100,
              subscriptionType: "free",
              favoriteServers: [],
              createdAt: new Date().toISOString()
            });
          } catch (error) {
            handleFirestoreError(auth, error, OperationType.WRITE, `users/${user.uid}`);
          }
        }
        setUser(user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#050505] text-white">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-[0_0_30px_rgba(37,99,235,0.4)]"></div>
          <p className="text-sm font-medium tracking-widest uppercase opacity-50">NexusVPN Initializing</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0A0A0A] text-gray-100 font-sans selection:bg-blue-500/30">
        <Routes>
          <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" />} />
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
        </Routes>
        <Toaster position="top-right" richColors theme="dark" />
      </div>
    </BrowserRouter>
  );
}

