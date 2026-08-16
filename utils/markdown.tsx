import type { ComponentProps } from 'react';

type AnchorProps = ComponentProps<'a'>;
type CodeProps = ComponentProps<'code'>;
type TableProps = ComponentProps<'table'>;

export const markdownComponents = {
  a: (props: AnchorProps) => (
    <a {...props} target="_blank" rel="noopener noreferrer" />
  ),
  code: ({ className, ...props }: CodeProps) => {
    const isBlock = /language-/.test(className ?? '');
    if (isBlock) {
      return <code className={className} {...props} />;
    }
    return <code className="prose-inline-code" {...props} />;
  },
  table: (props: TableProps) => (
    <div className="overflow-x-auto">
      <table {...props} />
    </div>
  ),
};
