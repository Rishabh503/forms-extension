import React, { useState, useEffect } from 'react';
import { Plus, Trash, Copy, Check, Link as LinkIcon, Edit, Save, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function App() {
  const [links, setLinks] = useState([]);
  const [newLink, setNewLink] = useState({ label: '', url: '' });
  const [copiedId, setCopiedId] = useState(null);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    // Check if chrome.storage is available (only in extension context)
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['userLinks'], (result) => {
        if (result.userLinks) {
          setLinks(result.userLinks);
        }
      });
    } else {
      // Fallback for local development
      const localLinks = JSON.parse(localStorage.getItem('userLinks') || '[]');
      setLinks(localLinks);
    }
  }, []);

  const saveLinksToStorage = (updatedLinks) => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ userLinks: updatedLinks });
    } else {
      localStorage.setItem('userLinks', JSON.stringify(updatedLinks));
    }
    setLinks(updatedLinks);
  };

  const handleAddLink = () => {
    if (newLink.label && newLink.url) {
      const updatedLinks = [...links, { id: Date.now(), label: newLink.label, url: newLink.url }];
      saveLinksToStorage(updatedLinks);
      setNewLink({ label: '', url: '' });
      setIsAdding(false);
    }
  };

  const handleDeleteLink = (id) => {
    const updatedLinks = links.filter(link => link.id !== id);
    saveLinksToStorage(updatedLinks);
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="container">
      <header style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: '1.25rem', margin: 0, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f8fafc' }}>
          <LinkIcon size={20} style={{ color: '#6366f1' }} />
          LinkVault
        </h1>
        <motion.button 
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsAdding(!isAdding)}
          className="btn-primary"
          style={{ width: '32px', height: '32px', padding: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {isAdding ? <X size={18} /> : <Plus size={18} />}
        </motion.button>
      </header>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass-card" 
            style={{ marginBottom: '1.5rem' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input 
                type="text" 
                placeholder="Label (e.g. LinkedIn)" 
                className="input-field"
                value={newLink.label}
                onChange={(e) => setNewLink({ ...newLink, label: e.target.value })}
              />
              <input 
                type="text" 
                placeholder="URL or Text" 
                className="input-field"
                value={newLink.url}
                onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
              />
              <button onClick={handleAddLink} className="btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>Add Entry</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="link-list">
        {links.length === 0 && !isAdding && (
          <div style={{ textAlign: 'center', color: '#94a3b8', marginTop: '3rem' }}>
            <LinkIcon size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
            <p style={{ margin: '0.5rem 0' }}>No links saved yet.</p>
            <p style={{ fontSize: '0.8rem', opacity: 0.7 }}>Add your first link to get started!</p>
          </div>
        )}
        <AnimatePresence initial={false}>
          {links.map((link) => (
            <motion.div 
              key={link.id} 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="link-item"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div style={{ overflow: 'hidden', marginRight: '1rem', flex: 1 }}>
                <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#f1f5f9' }}>{link.label}</p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{link.url}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexShrink: 0 }}>
                <motion.button 
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleCopy(link.url, link.id)}
                  style={{ background: 'transparent', border: 'none', color: copiedId === link.id ? '#10b981' : '#94a3b8', cursor: 'pointer', outline: 'none' }}
                  title="Copy to clipboard"
                >
                  {copiedId === link.id ? <Check size={18} /> : <Copy size={18} />}
                </motion.button>
                <motion.button 
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleDeleteLink(link.id)}
                  style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', outline: 'none', opacity: 0.7 }}
                  title="Delete link"
                >
                  <Trash size={18} />
                </motion.button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
