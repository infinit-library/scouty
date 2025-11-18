import React, { createContext, useContext, useState, useCallback } from 'react';

const UnreadMessageContext = createContext();

export const UnreadMessageProvider = ({ children }) => {
  const [unreadMessages, setUnreadMessages] = useState([]);
  const [userCount, setUserCount] = useState(0);

  return (
    <UnreadMessageContext.Provider value={{ unreadMessages, setUnreadMessages, userCount, setUserCount }}>
      {children}
    </UnreadMessageContext.Provider>
  );
};

export const useUnreadMessage = () => {
  const context = useContext(UnreadMessageContext);
  if (!context) {
    throw new Error('useUnreadMessage must be used within an UnreadMessageProvider');
  }
  return context;
};
