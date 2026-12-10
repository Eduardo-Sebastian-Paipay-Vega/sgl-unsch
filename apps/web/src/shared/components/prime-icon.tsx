import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Ban,
  Barcode,
  Box,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  CloudUpload,
  Copy,
  Download,
  Eye,
  EyeOff,
  File,
  FileSpreadsheet,
  FileText,
  FilterX,
  FolderOpen,
  HelpCircle,
  History,
  Home,
  Hourglass,
  IdCard,
  Image as ImageIcon,
  Inbox,
  Info,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  LogIn,
  Map,
  MapPin,
  Monitor,
  MoreVertical,
  Network,
  Paperclip,
  Pencil,
  Plus,
  PlusCircle,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Server,
  Shield,
  SlidersHorizontal,
  Table2,
  Trash2,
  Truck,
  Upload,
  User,
  UserMinus,
  UserPlus,
  Wallet,
  Wrench,
  type LucideIcon
} from 'lucide-react';

const PRIME_ICON_MAP: Record<string, LucideIcon> = {
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-right-arrow-left': ArrowLeftRight,
  ban: Ban,
  barcode: Barcode,
  box: Box,
  building: Building2,
  camera: Camera,
  check: Check,
  'check-circle': CheckCircle2,
  'check-square': CheckSquare,
  circle: Circle,
  clock: Clock,
  'cloud-upload': CloudUpload,
  copy: Copy,
  desktop: Monitor,
  download: Download,
  'ellipsis-v': MoreVertical,
  'exclamation-circle': AlertCircle,
  'exclamation-triangle': AlertTriangle,
  eye: Eye,
  'eye-slash': EyeOff,
  file: File,
  'file-excel': FileSpreadsheet,
  'file-pdf': FileText,
  'filter-slash': FilterX,
  'folder-open': FolderOpen,
  history: History,
  home: Home,
  hourglass: Hourglass,
  'id-card': IdCard,
  image: ImageIcon,
  inbox: Inbox,
  'info-circle': Info,
  key: KeyRound,
  list: List,
  lock: Lock,
  map: Map,
  'map-marker': MapPin,
  paperclip: Paperclip,
  pencil: Pencil,
  plus: Plus,
  'plus-circle': PlusCircle,
  print: Printer,
  qrcode: QrCode,
  'question-circle': HelpCircle,
  refresh: RefreshCw,
  replay: RotateCcw,
  save: Save,
  search: Search,
  send: Send,
  server: Server,
  shield: Shield,
  'sign-in': LogIn,
  sitemap: Network,
  'sliders-h': SlidersHorizontal,
  sync: RefreshCw,
  table: Table2,
  'th-large': LayoutGrid,
  times: XIconProxy,
  'times-circle': XCircleProxy,
  trash: Trash2,
  truck: Truck,
  upload: Upload,
  user: User,
  'user-minus': UserMinus,
  'user-plus': UserPlus,
  verified: BadgeCheck,
  wallet: Wallet,
  wrench: Wrench
};

// Lucide X and XCircle imported cleanly without shadowing
import { X as XIconProxy, XCircle as XCircleProxy } from 'lucide-react';

export interface ParsedPrimeIcon {
  key: string;
  spin: boolean;
}

/**
 * Normaliza nombres de icono en formato `'pi pi-plus'`, `'pi-plus'`, `'plus'` o `'pi pi-refresh pi-spin'`.
 */
export function parsePrimeIconName(raw: string): ParsedPrimeIcon {
  const tokens = raw.trim().split(/\s+/).filter(Boolean);
  const spin = tokens.includes('pi-spin');
  const candidate =
    tokens.find((t) => t !== 'pi' && t !== 'pi-spin' && t.startsWith('pi-')) ??
    tokens.find((t) => t !== 'pi' && t !== 'pi-spin') ??
    'circle';
  const key = candidate.startsWith('pi-') ? candidate.slice(3) : candidate;
  return { key, spin };
}

export interface PrimeIconProps {
  /** Nombre del icono (`'plus'`, `'pi-plus'` o `'pi pi-plus'`). */
  name: string;
  className?: string;
}

/**
 * Icono vectorial Lucide equivalente a PrimeIcons, garantizando renderizado nítido
 * sin depender de la fuente CSS `primeicons`.
 */
export function PrimeIcon({ name, className = 'w-4 h-4' }: PrimeIconProps) {
  const { key, spin } = parsePrimeIconName(name);
  const IconComp = PRIME_ICON_MAP[key] ?? Circle;
  const composed = `${className} shrink-0 ${spin ? 'animate-spin' : ''}`.trim();
  return <IconComp aria-hidden="true" className={composed} />;
}

/**
 * Factory compatible con `IconUtils.getJSXIcon` de PrimeReact 10.9.9
 * (`Button`, `SplitButton`, `MenuItem`, `Tag`, `TabPanel`, `confirmDialog`).
 * Propaga `options.iconProps.className` (`.p-button-icon`, `.p-menuitem-icon`, etc.).
 */
export function primeIcon(name: string, extraClassName = '') {
  const { key, spin } = parsePrimeIconName(name);
  const IconComp = PRIME_ICON_MAP[key] ?? Circle;

  return function renderPrimeReactIcon(options?: {
    iconProps?: { className?: string };
    [key: string]: unknown;
  }): React.ReactElement {
    const baseClass = options?.iconProps?.className ?? '';
    const finalClass = `w-4 h-4 shrink-0 ${baseClass} ${extraClassName} ${
      spin ? 'animate-spin' : ''
    }`.trim();

    return <IconComp aria-hidden="true" className={finalClass} />;
  };
}
