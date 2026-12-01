import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { Box, Scaling, Crosshair, Mountain, TrendingDown, ChartLine, Orbit, Split, Shapes, BrainCircuit, Layers, Sparkles, type LucideIcon } from 'lucide-react'

export interface ModuleDef {
  id: string
  title: string
  group: 'Playground' | 'Foundations' | 'Classical ML' | 'Neural Networks'
  icon: LucideIcon
  Component: LazyExoticComponent<ComponentType>
}

export const MODULES: ModuleDef[] = [
  { id: 'sandbox', title: 'Vector Space Sandbox', group: 'Playground', icon: Box, Component: lazy(() => import('./Sandbox')) },
  { id: 'determinant', title: 'Matrices & Determinants', group: 'Foundations', icon: Scaling, Component: lazy(() => import('./Determinant')) },
  { id: 'eigen', title: 'Eigenvalues & Eigenvectors', group: 'Foundations', icon: Crosshair, Component: lazy(() => import('./Eigen')) },
  { id: 'quadratic', title: 'Quadratic Forms', group: 'Foundations', icon: Mountain, Component: lazy(() => import('./Quadratic')) },
  { id: 'optimization', title: 'Gradients & Optimization', group: 'Foundations', icon: TrendingDown, Component: lazy(() => import('./Optimization')) },
  { id: 'regression', title: 'Analytical Regression', group: 'Classical ML', icon: ChartLine, Component: lazy(() => import('./Regression')) },
  { id: 'pca', title: 'Principal Component Analysis', group: 'Classical ML', icon: Orbit, Component: lazy(() => import('./PCA')) },
  { id: 'svm', title: 'Support Vector Machines', group: 'Classical ML', icon: Split, Component: lazy(() => import('./SVM')) },
  { id: 'gmm', title: 'Gaussian Mixtures & EM', group: 'Classical ML', icon: Shapes, Component: lazy(() => import('./GMM')) },
  { id: 'nn', title: 'Neural Network Training', group: 'Neural Networks', icon: BrainCircuit, Component: lazy(() => import('./NeuralNet')) },
  { id: 'resnet', title: 'Residual Connections', group: 'Neural Networks', icon: Layers, Component: lazy(() => import('./ResNet')) },
  { id: 'attention', title: 'Attention & Embeddings', group: 'Neural Networks', icon: Sparkles, Component: lazy(() => import('./Attention')) },
]
