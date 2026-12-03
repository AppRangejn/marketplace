import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Container } from '@mui/material';
import { EmptyState } from './EmptyState';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Container maxWidth="sm">
        <EmptyState
          title="Щось пішло не так"
          description="Сталася неочікувана помилка. Оновіть сторінку — якщо не допоможе, спробуйте пізніше."
          action={
            <Button
              variant="contained"
              onClick={() => window.location.assign('/')}
            >
              На головну
            </Button>
          }
        />
      </Container>
    );
  }
}
