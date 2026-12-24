import type { AstNodeSummary, ParseNode } from '../engine/types';

interface ParseTreeViewProps {
  node: ParseNode | AstNodeSummary;
  depth?: number;
}

export function ParseTreeView({ node, depth = 0 }: ParseTreeViewProps) {
  const label = 'kind' in node ? node.kind : node.label;
  const value = 'kind' in node ? node.label : node.value;
  const children = node.children ?? [];

  return (
    <div className={depth > 0 ? 'ml-4 border-l border-[#262A32] pl-3' : ''}>
      <div className="flex items-baseline gap-2 py-0.5 font-mono text-xs leading-5">
        <span className="text-[#9A958C]">{label}</span>
        {value !== undefined && (
          <>
            <span className="text-[#565B66]" aria-hidden="true">→</span>
            <span className="text-[#ECE8DF]">{value}</span>
          </>
        )}
      </div>
      {children.length > 0 && (
        <div>
          {children.map((child, idx) => (
            <ParseTreeView key={`${label}-${idx}`} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
