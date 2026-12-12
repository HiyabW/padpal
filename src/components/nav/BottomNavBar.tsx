import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import HomeIcon from '@mui/icons-material/Home';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import ChatBubbleIcon from '@mui/icons-material/ChatBubble';
import ChatBubbleOutlinedIcon from '@mui/icons-material/ChatBubbleOutlined';
import PersonIcon from '@mui/icons-material/Person';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { useAuth } from '../../context/AuthContext';
import './BottomNavBar.css';

type TabId = 'home' | 'chat' | 'profile';

type TabConfig = {
  id: TabId;
  label: string;
  path: string;
  match: (pathname: string, search: URLSearchParams, userId?: string) => boolean;
};

function isOwnProfilePath(
  pathname: string,
  search: URLSearchParams,
  userId?: string
) {
  if (pathname !== '/viewProfile') return false;
  if (search.get('as') === 'other') return false;
  const id = search.get('id');
  if (!id || id === 'undefined') return true;
  return Boolean(userId) && id === userId;
}

const TABS: TabConfig[] = [
  { id: 'home', label: 'Home', path: '/feed', match: (p) => p === '/feed' },
  { id: 'chat', label: 'Chat', path: '/chat', match: (p) => p === '/chat' },
  {
    id: 'profile',
    label: 'Profile',
    path: '/viewProfile',
    match: isOwnProfilePath,
  },
];

const ICONS: Record<
  TabId,
  { filled: typeof HomeIcon; outlined: typeof HomeOutlinedIcon }
> = {
  home: { filled: HomeIcon, outlined: HomeOutlinedIcon },
  chat: { filled: ChatBubbleIcon, outlined: ChatBubbleOutlinedIcon },
  profile: { filled: PersonIcon, outlined: PersonOutlineIcon },
};

type BottomNavBarProps = {
  showChatBadge?: boolean;
};

function BottomNavBar({ showChatBadge = false }: BottomNavBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const dockRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const [indicatorX, setIndicatorX] = useState(0);

  const search = new URLSearchParams(location.search);
  const userId = user?.id ? String(user.id) : undefined;
  const matchedTab = TABS.find((t) => t.match(location.pathname, search, userId))?.id;
  const activeTab = matchedTab ?? 'home';

  const moveIndicator = useCallback(() => {
    const btn = tabRefs.current[activeTab];
    if (!btn) return;
    setIndicatorX(btn.offsetLeft);
  }, [activeTab]);

  useEffect(() => {
    moveIndicator();
    window.addEventListener('resize', moveIndicator);
    return () => window.removeEventListener('resize', moveIndicator);
  }, [moveIndicator]);

  function triggerSpring() {
    const dock = dockRef.current;
    if (!dock) return;
    dock.classList.remove('is-bouncing');
    void dock.offsetWidth;
    dock.classList.add('is-bouncing');
    const onEnd = () => dock.classList.remove('is-bouncing');
    dock.addEventListener('animationend', onEnd, { once: true });
  }

  function handleTabClick(tab: TabConfig) {
    // Re-tapping Chat while already there returns to the matches list (no room back chevron).
    if (tab.id === 'chat' && activeTab === 'chat') {
      navigate('/chat', {
        replace: true,
        state: { chatListResetAt: Date.now() },
      });
      triggerSpring();
      return;
    }
    if (tab.id === matchedTab) return;
    if (tab.id === 'profile') {
      if (!user?.id) return;
      navigate(`/viewProfile?id=${user.id}`);
    } else {
      navigate(tab.path);
    }
    triggerSpring();
  }

  return (
    <div className="pp-bottom-nav-wrap">
      <nav ref={dockRef} className="pp-bottom-nav" aria-label="Bottom navigation">
        <div
          className="pp-bottom-nav__indicator"
          aria-hidden="true"
          style={{
            transform: `translateX(${indicatorX}px)`,
            opacity: matchedTab ? 1 : 0,
          }}
        />
        {TABS.map((tab) => {
          const isActive = tab.id === matchedTab;
          const Icon = isActive ? ICONS[tab.id].filled : ICONS[tab.id].outlined;
          const chatLabel =
            tab.id === 'chat' && showChatBadge ? 'Chat, unread messages' : tab.label;

          return (
            <button
              key={tab.id}
              type="button"
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              className="pp-bottom-nav__tab"
              aria-label={chatLabel}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleTabClick(tab)}
            >
              <Icon aria-hidden="true" />
              {tab.id === 'chat' && showChatBadge && (
                <span className="pp-bottom-nav__badge" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default BottomNavBar;
