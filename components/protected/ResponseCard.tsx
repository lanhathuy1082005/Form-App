"use client";

import { useState } from "react";

type Answer = {
  id: number;
  value: string | null;
  type: string;
  fields: { label: string; type: string } | null;
};

type Response = {
  id: number;
  submitted_by: string;
  forms: { id: number; title: string | null } | null;
  answers: Answer[];
};

type Props = {
  response: Response;
  role: string;
  currentUserId: string;
};

function AnswerValue({ answer }: { answer: Answer }) {
  const value = answer.value;

  if (!value) {
    return <span className="text-sm text-gray-400 italic">—</span>;
  }

  if (answer.type === "color") {
    return (
      <div className="flex items-center gap-2">
        <span
          className="inline-block w-4 h-4 rounded border border-gray-200 shrink-0"
          style={{ backgroundColor: value }}
        />
        <span className="text-sm font-mono text-gray-700">{value}</span>
      </div>
    );
  }

  return <span className="text-sm text-gray-800">{value}</span>;
}

export default function ResponseCard({
  response,
  role,
  currentUserId,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const isOwn = response.submitted_by === currentUserId;
  const formTitle = response.forms?.title ?? "Untitled form";
  const answerCount = response.answers.length;

  return (
    <article className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Header row — always visible, click to toggle */}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex flex-col gap-0.5">
          <span className="font-medium text-sm">{formTitle}</span>
          <div className="flex items-center gap-3">
            {role === "admin" && (
              <span className="text-xs text-gray-400">
                {isOwn
                  ? "Your submission"
                  : `by ${response.submitted_by.slice(0, 8)}…`}
              </span>
            )}
            {role !== "admin" && (
              <span className="text-xs text-gray-400">Your submission</span>
            )}
            <span className="text-xs text-gray-400">
              {answerCount} {answerCount === 1 ? "answer" : "answers"}
            </span>
            <span className="text-xs text-gray-300">#{response.id}</span>
          </div>
        </div>
        <span className="text-gray-400 text-sm shrink-0 ml-4">
          {expanded ? "↑" : "↓"}
        </span>
      </button>

      {/* Answers — shown when expanded */}
      {expanded && (
        <div className="border-t border-gray-100 px-4 py-4 flex flex-col gap-4">
          {response.answers.length === 0 && (
            <p className="text-sm text-gray-400">No answers recorded.</p>
          )}
          {response.answers.map((answer) => (
            <div key={answer.id} className="flex flex-col gap-1">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {answer.fields?.label ?? "Unknown field"}
              </span>
              <AnswerValue answer={answer} />
            </div>
          ))}
        </div>
      )}
    </article>
  );
}