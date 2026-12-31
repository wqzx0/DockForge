import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  House,
  Search,
  Settings,
  User,
  Mail,
  CalendarDays,
  Folder,
  Terminal,
  Code2,
  Globe,
  Download,
  Bell,
  ShoppingCart,
  MessageCircle,
  Phone,
  MapPin,
  Compass,
  ArrowLeft,
  PanelTop,
  File,
  FileText,
  Image,
  Music,
  Play,
  Video,
  Headphones,
  Clock,
  CheckSquare,
  BookOpen,
  Clipboard,
  Palette,
  PenTool,
  Layers,
  Crop,
  Monitor,
  Database,
  Cloud,
  Wifi,
  Cpu,
  Heart,
  Star,
  Sun,
  Moon,
  Link,
  Share2,
  Command,
  Box,
  Blocks,
  Gamepad2,
  Camera,
  Briefcase,
  MessageSquare,
  Hash,
  Plus,
  Trash2,
  GitBranch,
  FolderOpen,
  Bookmark,
  type LucideIcon,
} from 'lucide-react'
import github from 'simple-icons/icons/github.svg?raw'
import discord from 'simple-icons/icons/discord.svg?raw'
import instagram from 'simple-icons/icons/instagram.svg?raw'
import youtube from 'simple-icons/icons/youtube.svg?raw'
import typescript from 'simple-icons/icons/typescript.svg?raw'
import python from 'simple-icons/icons/python.svg?raw'
import react from 'simple-icons/icons/react.svg?raw'
import docker from 'simple-icons/icons/docker.svg?raw'
import figma from 'simple-icons/icons/figma.svg?raw'
import spotify from 'simple-icons/icons/spotify.svg?raw'
const linkedin =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 8h4v14H2zm2-6a2.3 2.3 0 1 0 0 4.6A2.3 2.3 0 0 0 4 2M9 8h4v2c.8-1.6 2.3-2.4 4.2-2.4 3.8 0 4.8 2.4 4.8 6.1V22h-4v-7.5c0-2.1-.6-3.1-2.3-3.1-1.8 0-2.7 1.3-2.7 3.3V22H9z"/></svg>'
const groups: Record<string, Record<string, LucideIcon | string>> = {
  Navigation: {
    Home: House,
    Search,
    Website: Globe,
    Compass,
    Map: MapPin,
    Back: ArrowLeft,
    Window: PanelTop,
    Link,
  },
  Communication: {
    Mail,
    Notifications: Bell,
    Chat: MessageCircle,
    Phone,
    Message: MessageSquare,
    Share: Share2,
  },
  Development: { Terminal, Code: Code2, GitHub: github, Branch: GitBranch, Command, Package: Box, Blocks },
  'Social Media': { Discord: discord, LinkedIn: linkedin, YouTube: youtube, Instagram: instagram, Hash },
  Files: { Folder, File, Text: FileText, Download, Image, Trash: Trash2, 'Open folder': FolderOpen },
  Multimedia: { Music, Play, Video, Headphones, Spotify: spotify, Camera, Gaming: Gamepad2 },
  Productivity: {
    Calendar: CalendarDays,
    Clock,
    Tasks: CheckSquare,
    Book: BookOpen,
    Clipboard,
    Work: Briefcase,
    Bookmark,
  },
  Design: { Palette, Pen: PenTool, Layers, Crop, Figma: figma },
  Technology: {
    Monitor,
    Database,
    Cloud,
    Wifi,
    Cpu,
    React: react,
    Python: python,
    TypeScript: typescript,
    Docker: docker,
  },
  General: { Settings, User, Heart, Star, Sun, Moon, 'Shopping Cart': ShoppingCart, Plus },
}
export const catalog = Object.entries(groups).flatMap(([group, icons]) =>
  Object.entries(icons).map(([name, value]) => ({
    group,
    name,
    svg:
      typeof value === 'string'
        ? value.replace('<svg ', '<svg fill="currentColor" ').replace(/<title>.*?<\/title>/, '')
        : renderToStaticMarkup(createElement(value)),
  })),
)
export const glyphs = Object.fromEntries(catalog.map(({ name, svg }) => [name, svg])) as Record<
  string,
  string
>
