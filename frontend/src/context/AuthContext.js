import { createContext, useState, useCallback, useEffect } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("Error loading user:", e);
      }
    }
    setLoading(false);
  }, []);

  const signup = useCallback((email, password, name, phone) => {
    const newUser = {
      id: Date.now(),
      email,
      password, // In production, NEVER store plain passwords!
      name,
      phone,
      avatar: `https://ui-avatars.com/api/?name=${name}&background=667eea&color=fff`,
      createdAt: new Date().toISOString(),
      routes: [],
      stats: {
        totalRoutes: 0,
        totalDistance: 0,
        totalTime: 0,
      },
    };
    setUser(newUser);
    localStorage.setItem("user", JSON.stringify(newUser));
    return newUser;
  }, []);

  const login = useCallback((email, password) => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const userData = JSON.parse(savedUser);
      if (userData.email === email && userData.password === password) {
        setUser(userData);
        return userData;
      }
    }
    throw new Error("Invalid email or password");
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("user");
  }, []);

  const updateProfile = useCallback((updates) => {
    const updated = { ...user, ...updates };
    setUser(updated);
    localStorage.setItem("user", JSON.stringify(updated));
    return updated;
  }, [user]);

  const addRoute = useCallback((route) => {
    const updated = {
      ...user,
      routes: [route, ...(user.routes || [])],
      stats: {
        ...user.stats,
        totalRoutes: (user.stats?.totalRoutes || 0) + 1,
        totalDistance: (user.stats?.totalDistance || 0) + (route.distance || 0),
      },
    };
    setUser(updated);
    localStorage.setItem("user", JSON.stringify(updated));
    return updated;
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, signup, login, logout, updateProfile, addRoute }}>
      {children}
    </AuthContext.Provider>
  );
};
