import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { Dices, Waypoints, ChartNoAxesCombined, Box, Hash, TriangleRight, Scaling, Crosshair, Mountain, TrendingDown, ChartLine, ChartSpline, Orbit, Split, Shapes, BrainCircuit, Layers, Sparkles, type LucideIcon } from 'lucide-react'
import type { Dict } from '@/i18n/en'

/** Titles and group names live in the i18n dictionary (`app.titles`, `app.groups`). */
export type ModuleId = keyof Dict['app']['titles']
export type GroupId = keyof Dict['app']['groups']

export interface ModuleDef {
  id: ModuleId
  group: GroupId
  icon: LucideIcon
  Component: LazyExoticComponent<ComponentType>
}

export const GROUPS: GroupId[] = ['playground', 'foundations', 'classical', 'neural']

export const MODULES: ModuleDef[] = [
  { id: 'sandbox', group: 'playground', icon: Box, Component: lazy(() => import('./Sandbox')) },
  { id: 'dot', group: 'foundations', icon: TriangleRight, Component: lazy(() => import('./Dot')) },
  { id: 'systems', group: 'foundations', icon: Hash, Component: lazy(() => import('./Systems')) },
  { id: 'determinant', group: 'foundations', icon: Scaling, Component: lazy(() => import('./Determinant')) },
  { id: 'eigen', group: 'foundations', icon: Crosshair, Component: lazy(() => import('./Eigen')) },
  { id: 'diagonalization', group: 'foundations', icon: Waypoints, Component: lazy(() => import('./Diagonalization')) },
  { id: 'quadratic', group: 'foundations', icon: Mountain, Component: lazy(() => import('./Quadratic')) },
  { id: 'optimization', group: 'foundations', icon: TrendingDown, Component: lazy(() => import('./Optimization')) },
  { id: 'regression', group: 'classical', icon: ChartLine, Component: lazy(() => import('./Regression')) },
  { id: 'ridge', group: 'classical', icon: ChartSpline, Component: lazy(() => import('./Ridge')) },
  { id: 'biasvar', group: 'classical', icon: ChartNoAxesCombined, Component: lazy(() => import('./BiasVar')) },
  { id: 'bootstrap', group: 'classical', icon: Dices, Component: lazy(() => import('./Bootstrap')) },
  { id: 'pca', group: 'classical', icon: Orbit, Component: lazy(() => import('./PCA')) },
  { id: 'svm', group: 'classical', icon: Split, Component: lazy(() => import('./SVM')) },
  { id: 'gmm', group: 'classical', icon: Shapes, Component: lazy(() => import('./GMM')) },
  { id: 'nn', group: 'neural', icon: BrainCircuit, Component: lazy(() => import('./NeuralNet')) },
  { id: 'resnet', group: 'neural', icon: Layers, Component: lazy(() => import('./ResNet')) },
  { id: 'attention', group: 'neural', icon: Sparkles, Component: lazy(() => import('./Attention')) },
]
