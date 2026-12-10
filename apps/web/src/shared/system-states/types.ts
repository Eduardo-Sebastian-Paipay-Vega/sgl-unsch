export type SystemErrorCode =
  | 400
  | 401
  | 403
  | 404
  | 429
  | 500
  | 502
  | 503
  | 504;

export type EmptyStateVariant = 'first-use' | 'no-results' | 'zero-inbox';

export type SkeletonVariant = 'table' | 'cards' | 'detail' | 'form';

export type IllustrationKind =
  | 'loader'
  | 'empty-first-use'
  | 'empty-no-results'
  | 'empty-zero-inbox'
  | 'success'
  | 'background-processing'
  | '400'
  | '401'
  | '403'
  | '404'
  | '429'
  | '500'
  | '502'
  | '503'
  | '504'
  | 'offline'
  | 'force-update';

export interface SystemStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  loading?: boolean;
  severity?: 'secondary' | 'success' | 'info' | 'warning' | 'danger' | 'contrast';
  outlined?: boolean;
}
