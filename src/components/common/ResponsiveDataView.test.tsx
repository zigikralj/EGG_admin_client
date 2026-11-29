import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ResponsiveDataView, MobileTablePagination } from './ResponsiveDataView';
import { useIsMobile } from '../../hooks/useIsMobile';

vi.mock('../../hooks/useIsMobile', () => ({
  useIsMobile: vi.fn(),
}));

interface SampleRow {
  id: string;
  name: string;
}

const sampleItems: SampleRow[] = [
  { id: '1', name: 'Item Alpha' },
  { id: '2', name: 'Item Beta' },
];

describe('ResponsiveDataView', () => {
  beforeEach(() => {
    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: false,
      isTabletOrMobile: false,
      isTouchDevice: false,
    });
  });

  it('renders desktopTable and skips mobile cards when isMobile is false', () => {
    const renderMobileCard = vi.fn((item: SampleRow) => <div>Card {item.name}</div>);

    render(
      <ResponsiveDataView
        items={sampleItems}
        keyExtractor={(item) => item.id}
        desktopTable={<table><tbody><tr><td>Desktop Table Content</td></tr></tbody></table>}
        renderMobileCard={renderMobileCard}
      />
    );

    expect(screen.getByText('Desktop Table Content')).toBeInTheDocument();
    expect(renderMobileCard).not.toHaveBeenCalled();
  });

  it('renders mobile cards and hides desktopTable when isMobile is true', () => {
    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: true,
      isTabletOrMobile: true,
      isTouchDevice: true,
    });

    render(
      <ResponsiveDataView
        items={sampleItems}
        keyExtractor={(item) => item.id}
        desktopTable={<div>Desktop Table Content</div>}
        renderMobileCard={(item) => <div key={item.id}>Mobile: {item.name}</div>}
      />
    );

    expect(screen.queryByText('Desktop Table Content')).not.toBeInTheDocument();
    expect(screen.getByText('Mobile: Item Alpha')).toBeInTheDocument();
    expect(screen.getByText('Mobile: Item Beta')).toBeInTheDocument();
  });

  it('renders loading spinner on mobile when isLoading is true and items is empty', () => {
    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: true,
      isTabletOrMobile: true,
      isTouchDevice: true,
    });

    render(
      <ResponsiveDataView
        items={[]}
        keyExtractor={(item: SampleRow) => item.id}
        desktopTable={<div>Desktop</div>}
        renderMobileCard={(item) => <div>{item.name}</div>}
        isLoading
      />
    );

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('renders emptyMessage on mobile when items are empty', () => {
    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: true,
      isTabletOrMobile: true,
      isTouchDevice: true,
    });

    render(
      <ResponsiveDataView
        items={[]}
        keyExtractor={(item: SampleRow) => item.id}
        desktopTable={<div>Desktop</div>}
        renderMobileCard={(item) => <div>{item.name}</div>}
        emptyMessage="Nothing to show"
      />
    );

    expect(screen.getByText('Nothing to show')).toBeInTheDocument();
  });
});

describe('MobileTablePagination', () => {
  it('shows labelRowsPerPage on desktop and hides it on mobile', () => {
    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: false,
      isTabletOrMobile: false,
      isTouchDevice: false,
    });

    const { rerender } = render(
      <MobileTablePagination
        component="div"
        count={25}
        page={0}
        onPageChange={vi.fn()}
        rowsPerPage={10}
        onRowsPerPageChange={vi.fn()}
        labelRowsPerPage="Rows per page:"
      />
    );

    expect(screen.getByText('Rows per page:')).toBeInTheDocument();

    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: true,
      isTabletOrMobile: true,
      isTouchDevice: true,
    });

    rerender(
      <MobileTablePagination
        component="div"
        count={25}
        page={0}
        onPageChange={vi.fn()}
        rowsPerPage={10}
        onRowsPerPageChange={vi.fn()}
        labelRowsPerPage="Rows per page:"
      />
    );

    expect(screen.queryByText('Rows per page:')).not.toBeInTheDocument();
    expect(screen.getByText('1–10 of 25')).toBeInTheDocument();
  });
});
