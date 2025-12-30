import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, VolumeX, Volume2, Sparkles, Star } from 'lucide-react';

// Game Constants
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const GRAVITY = 0.6;
const JUMP_FORCE = -12;
const MOVE_SPEED = 4;
const PLAYER_WIDTH = 32;
const PLAYER_HEIGHT = 48;

// Cute Pixel Font Style
const pixelFontStyle = {
  fontFamily: 'monospace',
  textShadow: '2px 2px 0px rgba(0,0,0,0.5)',
  imageRendering: 'pixelated' as const,
};

// Level Data with cute pink theme
const LEVELS = [
  {
    id: 1,
    name: "From Friends",
    subtitle: "Where comfort was found",
    emoji: "💙",
    color: '#ff1493',
    secondaryColor: '#ff69b4',
    bgGradient: ['#0a0014', '#1a0028', '#2d0050'],
    collectibles: [
      { x: 200, y: 400, message: "In your presence, I found peace I never knew I needed.", emoji: "🌸" },
      { x: 400, y: 350, message: "A friend who saw me for who I truly am.", emoji: "✨" },
      { x: 600, y: 300, message: "Simple moments that meant everything.", emoji: "💫" },
      { x: 750, y: 250, message: "Little did we know, this was just the beginning.", emoji: "🌙" },
    ],
    obstacles: [
      { type: 'spike', x: 300, y: 450 },
      { type: 'gap', x: 500, width: 80 },
    ],
    platforms: [
      { x: 0, y: 450, width: 300, height: 20 },
      { x: 350, y: 450, width: 150, height: 20 },
      { x: 580, y: 400, width: 120, height: 20 },
      { x: 700, y: 350, width: 100, height: 20 },
    ],
  },
  {
    id: 2,
    name: "The Struggles",
    subtitle: "Through the storm",
    emoji: "💜",
    color: '#ff1493',
    secondaryColor: '#9d00ff',
    bgGradient: ['#0a0014', '#1a0033', '#2d0066'],
    collectibles: [
      { x: 250, y: 350, message: "There were days when everything felt too heavy.", emoji: "🌧️" },
      { x: 450, y: 280, message: "But we chose to stay, even when it was hard.", emoji: "💪" },
      { x: 650, y: 200, message: "Every struggle made us stronger together.", emoji: "⚡" },
      { x: 750, y: 150, message: "Because some things are worth fighting for.", emoji: "🌟" },
    ],
    obstacles: [
      { type: 'spike', x: 200, y: 400 },
      { type: 'spike', x: 350, y: 330 },
      { type: 'gap', x: 520, width: 100 },
      { type: 'spike', x: 700, y: 250 },
    ],
    platforms: [
      { x: 0, y: 400, width: 200, height: 20 },
      { x: 250, y: 400, width: 100, height: 20 },
      { x: 380, y: 330, width: 140, height: 20 },
      { x: 620, y: 250, width: 80, height: 20 },
      { x: 720, y: 200, width: 80, height: 20 },
    ],
  },
  {
    id: 3,
    name: "Grateful Love",
    subtitle: "Our chosen journey",
    emoji: "💖",
    color: '#ff1493',
    secondaryColor: '#ff0080',
    bgGradient: ['#0a0014', '#1a001a', '#330033'],
    collectibles: [
      { x: 300, y: 350, message: "Grateful for every step we've taken together.", emoji: "🌺" },
      { x: 500, y: 300, message: "For choosing each other, every single day.", emoji: "💕" },
      { x: 650, y: 250, message: "This is not an ending, but a beautiful beginning.", emoji: "🎀" },
      { x: 780, y: 200, message: "April 11, 2025 - The start of forever.", emoji: "💝" },
    ],
    obstacles: [
      { type: 'gap', x: 400, width: 60 },
      { type: 'gap', x: 600, width: 40 },
    ],
    platforms: [
      { x: 0, y: 400, width: 250, height: 20 },
      { x: 300, y: 400, width: 100, height: 20 },
      { x: 460, y: 350, width: 140, height: 20 },
      { x: 640, y: 300, width: 100, height: 20 },
      { x: 750, y: 250, width: 50, height: 20 },
    ],
  },
];

type GameScreen = 'start' | 'levelIntro' | 'playing' | 'ending';

export default function PixelQuest() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [screen, setScreen] = useState<GameScreen>('start');
  const [currentLevel, setCurrentLevel] = useState(0);
  const [player, setPlayer] = useState({ x: 50, y: 300, vx: 0, vy: 0, onGround: false });
  const [keys, setKeys] = useState({ left: false, right: false, jump: false });
  const [collectedItems, setCollectedItems] = useState<number[]>([]);
  const [currentMessage, setCurrentMessage] = useState<{ text: string; emoji: string } | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [totalCollected, setTotalCollected] = useState(0);
  const animationFrameRef = useRef<number>();
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize Audio Context
  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Play sound effect
  const playSound = useCallback((frequency: number, duration: number, type: OscillatorType = 'sine') => {
    if (isMuted || !audioContextRef.current) return;
    
    const oscillator = audioContextRef.current.createOscillator();
    const gainNode = audioContextRef.current.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContextRef.current.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(0.1, audioContextRef.current.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + duration);
    
    oscillator.start(audioContextRef.current.currentTime);
    oscillator.stop(audioContextRef.current.currentTime + duration);
  }, [isMuted]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') setKeys(k => ({ ...k, left: true }));
      if (e.key === 'ArrowRight' || e.key === 'd') setKeys(k => ({ ...k, right: true }));
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setKeys(k => ({ ...k, jump: true }));
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') setKeys(k => ({ ...k, left: false }));
      if (e.key === 'ArrowRight' || e.key === 'd') setKeys(k => ({ ...k, right: false }));
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') setKeys(k => ({ ...k, jump: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Game Loop
  useEffect(() => {
    if (screen !== 'playing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const level = LEVELS[currentLevel];

    const gameLoop = () => {
      // Update player physics
      setPlayer(prev => {
        let newVx = prev.vx;
        let newVy = prev.vy;
        let newX = prev.x;
        let newY = prev.y;
        let newOnGround = false;

        // Horizontal movement
        if (keys.left) newVx = -MOVE_SPEED;
        else if (keys.right) newVx = MOVE_SPEED;
        else newVx = 0;

        // Apply gravity
        newVy += GRAVITY;

        // Jump
        if (keys.jump && prev.onGround) {
          newVy = JUMP_FORCE;
          playSound(600, 0.15, 'square');
        }

        // Update position
        newX += newVx;
        newY += newVy;

        // Platform collision
        level.platforms.forEach(platform => {
          if (
            newX + PLAYER_WIDTH > platform.x &&
            newX < platform.x + platform.width &&
            prev.y + PLAYER_HEIGHT <= platform.y &&
            newY + PLAYER_HEIGHT >= platform.y
          ) {
            newY = platform.y - PLAYER_HEIGHT;
            newVy = 0;
            newOnGround = true;
          }
        });

        // Boundaries
        if (newX < 0) newX = 0;
        if (newX > CANVAS_WIDTH - PLAYER_WIDTH) newX = CANVAS_WIDTH - PLAYER_WIDTH;
        if (newY > CANVAS_HEIGHT) {
          // Reset player
          newX = 50;
          newY = 300;
          newVy = 0;
          playSound(200, 0.2, 'sawtooth');
        }

        return { x: newX, y: newY, vx: newVx, vy: newVy, onGround: newOnGround };
      });

      // Check collectibles
      level.collectibles.forEach((collectible, index) => {
        if (
          !collectedItems.includes(index) &&
          Math.abs(player.x - collectible.x) < 40 &&
          Math.abs(player.y - collectible.y) < 40
        ) {
          setCollectedItems(prev => [...prev, index]);
          setTotalCollected(prev => prev + 1);
          setCurrentMessage({ text: collectible.message, emoji: collectible.emoji });
          playSound(1000, 0.3, 'sine');
          setTimeout(() => setCurrentMessage(null), 5000);
        }
      });

      // Check if level complete
      if (player.x > CANVAS_WIDTH - 100 && currentLevel < LEVELS.length - 1) {
        setScreen('levelIntro');
        setCurrentLevel(currentLevel + 1);
        setPlayer({ x: 50, y: 300, vx: 0, vy: 0, onGround: false });
        setCollectedItems([]);
      } else if (player.x > CANVAS_WIDTH - 100 && currentLevel === LEVELS.length - 1) {
        setScreen('ending');
      }

      // Render
      drawGame(ctx, level);

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [screen, currentLevel, player, keys, collectedItems, playSound]);

  const drawGame = (ctx: CanvasRenderingContext2D, level: typeof LEVELS[0]) => {
    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    level.bgGradient.forEach((color, i) => {
      gradient.addColorStop(i / (level.bgGradient.length - 1), color);
    });
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Cute twinkling stars
    for (let i = 0; i < 80; i++) {
      const x = (i * 37) % CANVAS_WIDTH;
      const y = (i * 53) % CANVAS_HEIGHT;
      const twinkle = Math.sin(Date.now() * 0.005 + i) * 0.5 + 0.5;
      const starSize = (i % 3) + 1;
      
      // Draw cute star shape
      ctx.shadowBlur = 8;
      ctx.shadowColor = i % 2 === 0 ? '#ff1493' : '#ff69b4';
      ctx.fillStyle = `rgba(255, 20, 147, ${twinkle})`;
      
      // Simple plus shape for stars
      ctx.fillRect(x - starSize/2, y - starSize*1.5, starSize, starSize * 3);
      ctx.fillRect(x - starSize*1.5, y - starSize/2, starSize * 3, starSize);
    }

    // Cute floating hearts
    for (let i = 0; i < 10; i++) {
      const x = ((i * 80) + Date.now() * 0.02) % CANVAS_WIDTH;
      const y = 100 + Math.sin(Date.now() * 0.001 + i) * 50 + i * 40;
      
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ff1493';
      ctx.fillStyle = `rgba(255, 105, 180, 0.3)`;
      
      // Draw pixel heart
      ctx.fillRect(x - 2, y, 2, 2);
      ctx.fillRect(x + 2, y, 2, 2);
      ctx.fillRect(x - 4, y + 2, 10, 2);
      ctx.fillRect(x - 2, y + 4, 6, 2);
      ctx.fillRect(x, y + 6, 2, 2);
    }

    // Platforms with cute rounded pixel style and RGB glow
    ctx.shadowBlur = 25;
    level.platforms.forEach((platform, idx) => {
      const glowPhase = (Date.now() * 0.002 + idx * 0.5) % (Math.PI * 2);
      const glowR = Math.sin(glowPhase) * 127 + 128;
      const glowG = Math.sin(glowPhase + Math.PI * 2/3) * 127 + 128;
      const glowB = Math.sin(glowPhase + Math.PI * 4/3) * 127 + 128;
      
      ctx.shadowColor = `rgb(${glowR}, ${glowG}, ${glowB})`;
      
      // Main platform
      ctx.fillStyle = level.color;
      ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
      
      // Cute decorative pixels on top
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      for (let i = 0; i < platform.width; i += 16) {
        ctx.fillRect(platform.x + i, platform.y, 4, 4);
      }
      
      // Bottom glow
      ctx.fillStyle = level.secondaryColor;
      ctx.fillRect(platform.x + 2, platform.y + platform.height - 4, platform.width - 4, 4);
    });

    // Cute obstacles
    level.obstacles.forEach((obstacle, idx) => {
      if (obstacle.type === 'spike') {
        // Cute glowing spikes with RGB effect
        const spikeGlow = Math.sin(Date.now() * 0.003 + idx) * 127 + 128;
        ctx.shadowColor = `rgb(255, ${spikeGlow}, ${spikeGlow})`;
        ctx.shadowBlur = 20;
        
        for (let i = 0; i < 3; i++) {
          // Spike body
          ctx.fillStyle = '#ff1493';
          ctx.fillRect(obstacle.x + i * 12, obstacle.y, 10, 4);
          ctx.fillRect(obstacle.x + i * 12 + 2, obstacle.y - 4, 6, 4);
          ctx.fillRect(obstacle.x + i * 12 + 4, obstacle.y - 8, 2, 4);
          
          // White highlight
          ctx.fillStyle = 'white';
          ctx.fillRect(obstacle.x + i * 12 + 4, obstacle.y - 8, 2, 2);
        }
      }
    });

    // Collectibles with super cute bouncing hearts
    ctx.shadowBlur = 30;
    level.collectibles.forEach((collectible, index) => {
      if (!collectedItems.includes(index)) {
        const bounce = Math.sin(Date.now() * 0.005 + index) * 8;
        const pulse = Math.sin(Date.now() * 0.003 + index) * 0.3 + 1;
        const size = 20 * pulse;
        
        const y = collectible.y + bounce;
        
        // RGB cycling glow
        const hue = (Date.now() * 0.1 + index * 60) % 360;
        ctx.shadowColor = `hsl(${hue}, 100%, 70%)`;
        
        // Draw pixel heart collectible
        const heartX = collectible.x - size/2;
        const heartY = y - size/2;
        
        // Outer glow
        ctx.fillStyle = `hsla(${hue}, 100%, 70%, 0.6)`;
        ctx.fillRect(heartX - 2, heartY + 4, size + 4, size - 4);
        
        // Main heart
        ctx.fillStyle = '#ff1493';
        ctx.fillRect(heartX, heartY + 6, 4, 4);
        ctx.fillRect(heartX + size - 4, heartY + 6, 4, 4);
        ctx.fillRect(heartX - 2, heartY + 10, size + 4, 4);
        ctx.fillRect(heartX, heartY + 14, size, 4);
        ctx.fillRect(heartX + 2, heartY + 18, size - 4, 4);
        ctx.fillRect(heartX + 4, heartY + 22, size - 8, 2);
        
        // White sparkle
        ctx.fillStyle = 'white';
        ctx.fillRect(heartX + 2, heartY + 8, 3, 3);
        
        // Emoji text
        ctx.shadowBlur = 5;
        ctx.font = '20px Arial';
        ctx.fillText(collectible.emoji, collectible.x - 10, y - 25);
      }
    });

    // Player (Angga) - Cute pixel character with RGB outline
    const walkCycle = Math.floor(Date.now() * 0.01) % 2;
    const legOffset = player.vx !== 0 ? (walkCycle === 0 ? 2 : -2) : 0;
    
    ctx.shadowBlur = 25;
    const playerHue = (Date.now() * 0.1) % 360;
    ctx.shadowColor = `hsl(${playerHue}, 100%, 70%)`;
    
    // Legs with walk animation
    ctx.fillStyle = '#2c5282';
    ctx.fillRect(player.x + 10 + legOffset, player.y + 36, 5, 12);
    ctx.fillRect(player.x + 17 - legOffset, player.y + 36, 5, 12);
    
    // Body - cute outfit
    ctx.fillStyle = '#4a5568';
    ctx.fillRect(player.x + 8, player.y + 20, 16, 16);
    
    // Arms
    ctx.fillStyle = '#d4a574';
    ctx.fillRect(player.x + 6, player.y + 22, 3, 10);
    ctx.fillRect(player.x + 23, player.y + 22, 3, 10);
    
    // Head
    ctx.fillStyle = '#d4a574';
    ctx.fillRect(player.x + 10, player.y + 4, 12, 16);
    
    // Hair - cute style
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(player.x + 8, player.y, 16, 8);
    ctx.fillRect(player.x + 6, player.y + 4, 3, 4);
    ctx.fillRect(player.x + 23, player.y + 4, 3, 4);
    
    // Eyes - kawaii style
    ctx.fillStyle = '#000';
    ctx.fillRect(player.x + 12, player.y + 10, 2, 3);
    ctx.fillRect(player.x + 18, player.y + 10, 2, 3);
    
    // Cute blush
    ctx.fillStyle = '#ff69b4';
    ctx.fillRect(player.x + 9, player.y + 14, 2, 1);
    ctx.fillRect(player.x + 21, player.y + 14, 2, 1);
    
    // Smile
    ctx.fillStyle = '#000';
    ctx.fillRect(player.x + 13, player.y + 16, 6, 1);
    
    // RGB outline glow
    ctx.strokeStyle = `hsl(${playerHue}, 100%, 70%)`;
    ctx.lineWidth = 3;
    ctx.strokeRect(player.x + 6, player.y, 20, 48);

    // Level goal - cute portal with sparkles
    const goalX = CANVAS_WIDTH - 70;
    const goalY = 280;
    const portalPulse = Math.sin(Date.now() * 0.004) * 15 + 35;
    
    ctx.shadowBlur = 40;
    ctx.shadowColor = '#00ffaa';
    
    // Portal rings
    for (let i = 3; i > 0; i--) {
      const ringSize = portalPulse + i * 15;
      const alpha = 0.3 / i;
      ctx.fillStyle = `rgba(0, 255, 170, ${alpha})`;
      ctx.fillRect(goalX - ringSize/2, goalY - ringSize/2, ringSize, ringSize);
    }
    
    // Center portal
    ctx.fillStyle = '#00ffaa';
    ctx.fillRect(goalX - 15, goalY - 15, 30, 30);
    
    // Sparkles around portal
    for (let i = 0; i < 8; i++) {
      const angle = (Date.now() * 0.003 + i * Math.PI / 4);
      const sparkleX = goalX + Math.cos(angle) * 40;
      const sparkleY = goalY + Math.sin(angle) * 40;
      ctx.fillStyle = 'white';
      ctx.fillRect(sparkleX - 2, sparkleY - 2, 4, 4);
      ctx.fillRect(sparkleX - 1, sparkleY - 4, 2, 8);
      ctx.fillRect(sparkleX - 4, sparkleY - 1, 8, 2);
    }
    
    // Arrow
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'white';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('→', goalX - 8, goalY + 8);

    ctx.shadowBlur = 0;
  };

  const startGame = () => {
    setScreen('levelIntro');
    setCurrentLevel(0);
    setPlayer({ x: 50, y: 300, vx: 0, vy: 0, onGround: false });
    setCollectedItems([]);
    setTotalCollected(0);
  };

  const startLevel = () => {
    setScreen('playing');
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 overflow-hidden relative">
      {/* Cute animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-black via-purple-950 to-black" />
        {/* Floating pink orbs */}
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: 200 + i * 50,
              height: 200 + i * 50,
              background: `radial-gradient(circle, rgba(255, 20, 147, 0.3), transparent)`,
              left: `${20 + i * 15}%`,
              top: `${10 + i * 20}%`,
              filter: 'blur(60px)',
            }}
            animate={{
              y: [0, -30, 0],
              x: [0, 20, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 5 + i,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Cute floating sparkles */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -100],
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              delay: i * 0.3,
              ease: 'easeOut',
            }}
          >
            <Star className="w-4 h-4 text-pink-400 fill-pink-400" />
          </motion.div>
        ))}
      </div>

      {/* Cute mute button */}
      <motion.button
        onClick={() => setIsMuted(!isMuted)}
        className="absolute top-6 right-6 z-50 p-4 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 transition-all shadow-lg"
        style={{
          boxShadow: '0 0 30px rgba(255, 20, 147, 0.6)',
        }}
        whileHover={{ scale: 1.1, rotate: 5 }}
        whileTap={{ scale: 0.9 }}
      >
        {isMuted ? (
          <VolumeX className="w-6 h-6 text-white" />
        ) : (
          <Volume2 className="w-6 h-6 text-white" />
        )}
      </motion.button>

      <AnimatePresence mode="wait">
        {/* Cute Start Screen */}
        {screen === 'start' && (
          <motion.div
            key="start"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="text-center z-10 max-w-2xl"
          >
            {/* Cute pixel heart logo */}
            <motion.div
              className="mb-8 flex justify-center"
              animate={{
                y: [0, -10, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <div className="relative">
                <div
                  className="text-9xl"
                  style={{
                    filter: 'drop-shadow(0 0 40px #ff1493)',
                  }}
                >
                  💖
                </div>
                <motion.div
                  className="absolute -top-4 -right-4"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                >
                  <Sparkles className="w-8 h-8 text-pink-400 fill-pink-400" />
                </motion.div>
              </div>
            </motion.div>

            <motion.h1
              className="mb-6 relative"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <span
                className="block text-7xl font-bold tracking-wider"
                style={{
                  ...pixelFontStyle,
                  background: 'linear-gradient(45deg, #ff1493, #ff69b4, #ff1493)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 0 30px rgba(255, 20, 147, 0.8))',
                  backgroundSize: '200% 200%',
                }}
              >
                PIXEL QUEST
              </span>
              <motion.div
                className="absolute -top-6 left-1/2 transform -translate-x-1/2"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <Star className="w-6 h-6 text-yellow-300 fill-yellow-300" />
              </motion.div>
            </motion.h1>

            <motion.div
              className="bg-black/60 backdrop-blur-xl border-4 border-pink-500 rounded-3xl p-6 mb-8 relative overflow-hidden"
              style={{
                boxShadow: '0 0 40px rgba(255, 20, 147, 0.6)',
              }}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <div className="absolute top-2 right-2">
                <Heart className="w-5 h-5 text-pink-400 fill-pink-400" />
              </div>
              <p className="text-4xl font-bold mb-2 text-pink-300" style={pixelFontStyle}>
                For Angga ✨
              </p>
              <p className="text-lg text-pink-200/80 italic">
                A journey from friendship to forever
              </p>
            </motion.div>

            <motion.div
              className="space-y-4 mb-10"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <div className="flex items-center justify-center gap-8">
                <motion.div
                  className="flex flex-col items-center gap-3"
                  whileHover={{ scale: 1.1 }}
                >
                  <div className="flex gap-2">
                    <kbd className="px-4 py-3 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl border-2 border-pink-300 shadow-lg text-white font-bold">←</kbd>
                    <kbd className="px-4 py-3 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl border-2 border-pink-300 shadow-lg text-white font-bold">→</kbd>
                  </div>
                  <span className="text-white font-bold">Move</span>
                </motion.div>
                
                <motion.div
                  className="flex flex-col items-center gap-3"
                  whileHover={{ scale: 1.1 }}
                >
                  <kbd className="px-6 py-3 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl border-2 border-pink-300 shadow-lg text-white font-bold">SPACE</kbd>
                  <span className="text-white font-bold">Jump</span>
                </motion.div>
              </div>
            </motion.div>

            <motion.button
              onClick={startGame}
              className="relative px-16 py-5 text-3xl font-bold rounded-3xl overflow-hidden group"
              style={{
                background: 'linear-gradient(135deg, #ff1493, #ff69b4, #ff1493)',
                backgroundSize: '200% 200%',
                boxShadow: '0 0 40px rgba(255, 20, 147, 0.8), 0 0 60px rgba(255, 105, 180, 0.4)',
              }}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 }}
              whileHover={{
                scale: 1.05,
                boxShadow: '0 0 50px rgba(255, 20, 147, 1), 0 0 80px rgba(255, 105, 180, 0.6)',
              }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="relative z-10 text-white" style={pixelFontStyle}>
                ♥ START JOURNEY ♥
              </span>
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-20"
                animate={{ x: ['-200%', '200%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />
            </motion.button>

            <motion.div
              className="mt-10 flex items-center justify-center gap-3 text-pink-300"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              <Sparkles className="w-5 h-5 fill-current" />
              <p className="font-bold">Made with love for Angga Firmansyah</p>
              <Sparkles className="w-5 h-5 fill-current" />
            </motion.div>
          </motion.div>
        )}

        {/* Cute Level Intro Screen */}
        {screen === 'levelIntro' && (
          <motion.div
            key="levelIntro"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            className="text-center z-10"
          >
            <motion.div
              className="text-9xl mb-8"
              animate={{
                scale: [1, 1.2, 1],
                rotate: [0, 10, -10, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                filter: `drop-shadow(0 0 50px ${LEVELS[currentLevel].color})`,
              }}
            >
              {LEVELS[currentLevel].emoji}
            </motion.div>

            <motion.div
              className="bg-black/70 backdrop-blur-xl border-4 rounded-3xl p-10 relative overflow-hidden"
              style={{
                borderColor: LEVELS[currentLevel].color,
                boxShadow: `0 0 50px ${LEVELS[currentLevel].color}`,
              }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.2 }}
            >
              {/* Decorative corners */}
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-6 h-6"
                  style={{
                    background: LEVELS[currentLevel].color,
                    top: i < 2 ? 8 : 'auto',
                    bottom: i >= 2 ? 8 : 'auto',
                    left: i % 2 === 0 ? 8 : 'auto',
                    right: i % 2 === 1 ? 8 : 'auto',
                  }}
                />
              ))}

              <motion.div
                className="inline-block px-6 py-2 rounded-full mb-4"
                style={{
                  background: LEVELS[currentLevel].color,
                  boxShadow: `0 0 30px ${LEVELS[currentLevel].color}`,
                }}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <span className="text-2xl font-bold text-white" style={pixelFontStyle}>
                  LEVEL {currentLevel + 1}
                </span>
              </motion.div>

              <h3 className="text-5xl font-bold text-white mb-3" style={pixelFontStyle}>
                {LEVELS[currentLevel].name}
              </h3>
              <p className="text-2xl text-pink-200 italic mb-8">
                {LEVELS[currentLevel].subtitle}
              </p>

              <motion.button
                onClick={startLevel}
                className="px-12 py-4 text-2xl font-bold rounded-2xl"
                style={{
                  background: `linear-gradient(135deg, ${LEVELS[currentLevel].color}, ${LEVELS[currentLevel].secondaryColor})`,
                  boxShadow: `0 0 40px ${LEVELS[currentLevel].color}`,
                  ...pixelFontStyle,
                }}
                whileHover={{
                  scale: 1.05,
                  boxShadow: `0 0 60px ${LEVELS[currentLevel].color}`,
                }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="text-white">LET'S GO! →</span>
              </motion.button>
            </motion.div>
          </motion.div>
        )}

        {/* Playing Screen with cute UI */}
        {screen === 'playing' && (
          <motion.div
            key="playing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="z-10"
          >
            <div className="relative">
              {/* Cute level header */}
              <motion.div
                className="absolute -top-24 left-0 right-0 flex items-center justify-between px-8"
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
              >
                <div
                  className="flex items-center gap-4 bg-black/70 backdrop-blur-xl border-4 rounded-2xl px-6 py-3"
                  style={{
                    borderColor: LEVELS[currentLevel].color,
                    boxShadow: `0 0 30px ${LEVELS[currentLevel].color}`,
                  }}
                >
                  <span className="text-3xl">{LEVELS[currentLevel].emoji}</span>
                  <div>
                    <h3 className="text-2xl font-bold text-white" style={pixelFontStyle}>
                      {LEVELS[currentLevel].name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
                      <span className="text-white font-mono">
                        {collectedItems.length}/{LEVELS[currentLevel].collectibles.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className="bg-black/70 backdrop-blur-xl border-4 rounded-2xl px-6 py-3"
                  style={{
                    borderColor: LEVELS[currentLevel].secondaryColor,
                    boxShadow: `0 0 30px ${LEVELS[currentLevel].secondaryColor}`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-yellow-300 fill-yellow-300" />
                    <span className="text-xl font-bold text-white">
                      Total: {totalCollected}
                    </span>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="relative"
              >
                <canvas
                  ref={canvasRef}
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="border-8 rounded-3xl"
                  style={{
                    borderColor: LEVELS[currentLevel].color,
                    boxShadow: `0 0 60px ${LEVELS[currentLevel].color}, inset 0 0 40px rgba(0,0,0,0.5)`,
                    imageRendering: 'pixelated',
                  }}
                />
              </motion.div>

              {/* Cute message popup */}
              <AnimatePresence>
                {currentMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: 50, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -50, scale: 0.8 }}
                    className="absolute bottom-12 left-1/2 -translate-x-1/2 max-w-lg"
                  >
                    <motion.div
                      className="relative bg-black/90 backdrop-blur-xl border-4 rounded-3xl p-6"
                      style={{
                        borderColor: LEVELS[currentLevel].color,
                        boxShadow: `0 0 50px ${LEVELS[currentLevel].color}`,
                      }}
                      animate={{
                        boxShadow: [
                          `0 0 50px ${LEVELS[currentLevel].color}`,
                          `0 0 70px ${LEVELS[currentLevel].color}`,
                          `0 0 50px ${LEVELS[currentLevel].color}`,
                        ],
                      }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      {/* Cute corner decorations */}
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-5xl">
                        {currentMessage.emoji}
                      </div>

                      <p className="text-white text-center text-xl italic leading-relaxed pt-4">
                        "{currentMessage.text}"
                      </p>

                      {/* Sparkle decorations */}
                      <div className="absolute -bottom-2 -right-2">
                        <Sparkles className="w-6 h-6 text-pink-400 fill-pink-400" />
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Cute Ending Screen */}
        {screen === 'ending' && (
          <motion.div
            key="ending"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="z-10 max-w-4xl px-8"
          >
            {/* Celebration animation */}
            <motion.div
              className="text-center mb-10"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 1 }}
            >
              <motion.div
                className="relative inline-block"
                animate={{
                  y: [0, -20, 0],
                }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <div
                  className="text-[150px]"
                  style={{
                    filter: 'drop-shadow(0 0 60px #ff1493)',
                  }}
                >
                  💖
                </div>
                {[...Array(8)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute"
                    style={{
                      top: '50%',
                      left: '50%',
                    }}
                    animate={{
                      x: [0, Math.cos(i * Math.PI / 4) * 100],
                      y: [0, Math.sin(i * Math.PI / 4) * 100],
                      opacity: [1, 0],
                      scale: [0, 1.5],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      delay: i * 0.1,
                    }}
                  >
                    <Star className="w-6 h-6 text-pink-400 fill-pink-400" />
                  </motion.div>
                ))}
              </motion.div>

              <motion.h2
                className="text-5xl font-bold mb-4"
                style={{
                  ...pixelFontStyle,
                  background: 'linear-gradient(45deg, #ff1493, #ff69b4)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 0 30px rgba(255, 20, 147, 0.8))',
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                ✨ JOURNEY COMPLETE ✨
              </motion.h2>

              <motion.div
                className="flex items-center justify-center gap-3 text-2xl text-pink-300 mb-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
              >
                <Heart className="w-6 h-6 fill-current" />
                <span className="font-bold">All {totalCollected} Memories Collected!</span>
                <Heart className="w-6 h-6 fill-current" />
              </motion.div>
            </motion.div>

            {/* Letter */}
            <motion.div
              className="bg-black/80 backdrop-blur-xl border-8 border-pink-500 rounded-[3rem] p-12 mb-10 relative overflow-hidden"
              style={{
                boxShadow: '0 0 80px rgba(255, 20, 147, 0.6)',
              }}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
            >
              {/* Decorative elements */}
              <div className="absolute top-6 left-6">
                <Heart className="w-8 h-8 text-pink-400 fill-pink-400" />
              </div>
              <div className="absolute top-6 right-6">
                <Heart className="w-8 h-8 text-pink-400 fill-pink-400" />
              </div>
              <div className="absolute bottom-6 left-6">
                <Sparkles className="w-8 h-8 text-pink-400 fill-pink-400" />
              </div>
              <div className="absolute bottom-6 right-6">
                <Sparkles className="w-8 h-8 text-pink-400 fill-pink-400" />
              </div>

              <motion.h3
                className="text-4xl font-bold text-center mb-8"
                style={{
                  background: 'linear-gradient(135deg, #ff1493, #ff69b4)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  ...pixelFontStyle,
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
              >
                For Angga Firmansyah,
              </motion.h3>

              <div className="space-y-6 text-white/95 text-xl leading-relaxed text-center">
                <motion.p
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.4 }}
                >
                  We began as two people who found comfort in each other,<br />
                  as friends, as close companions,<br />
                  never knowing we would come this far.
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.6 }}
                >
                  Our journey was not always easy.<br />
                  There were struggles, exhaustion,<br />
                  and moments when staying felt harder than leaving.<br />
                  But we chose to remain.
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.8 }}
                >
                  I am grateful.<br />
                  Grateful that the universe brought me to you,<br />
                  and grateful that until today,<br />
                  we continue to choose each other.
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 2.0 }}
                >
                  Thank you for walking with me,<br />
                  not only in happiness,<br />
                  but also through the difficult times.
                </motion.p>

                <motion.div
                  className="py-8"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 2.2 }}
                >
                  <div
                    className="inline-block px-8 py-4 rounded-3xl text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #ff1493, #ff69b4)',
                      boxShadow: '0 0 40px rgba(255, 20, 147, 0.8)',
                      ...pixelFontStyle,
                    }}
                  >
                    April 11, 2025
                  </div>
                </motion.div>

                <motion.p
                  className="text-2xl italic text-pink-200"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 2.4 }}
                >
                  May this date not only be a memory,<br />
                  but the beginning of a much longer journey.
                </motion.p>

                <motion.div
                  className="pt-8"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.6 }}
                >
                  <p className="text-2xl text-pink-300 mb-2">
                    With all my heart,
                  </p>
                  <p
                    className="text-4xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #ff1493, #ff69b4)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      ...pixelFontStyle,
                    }}
                  >
                    Shinta Alya Ramadani
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Heart className="w-6 h-6 text-pink-400 fill-pink-400" />
                    <Heart className="w-8 h-8 text-pink-400 fill-pink-400" />
                    <Heart className="w-6 h-6 text-pink-400 fill-pink-400" />
                  </div>
                </motion.div>
              </div>
            </motion.div>

            {/* Play again button */}
            <motion.div
              className="text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.8 }}
            >
              <motion.button
                onClick={startGame}
                className="px-12 py-5 text-2xl font-bold rounded-3xl"
                style={{
                  background: 'linear-gradient(135deg, #ff1493, #ff69b4)',
                  boxShadow: '0 0 40px rgba(255, 20, 147, 0.8)',
                  ...pixelFontStyle,
                }}
                whileHover={{
                  scale: 1.05,
                  boxShadow: '0 0 60px rgba(255, 20, 147, 1)',
                }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="text-white flex items-center gap-3">
                  <Heart className="w-6 h-6 fill-current" />
                  PLAY AGAIN
                  <Heart className="w-6 h-6 fill-current" />
                </span>
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
