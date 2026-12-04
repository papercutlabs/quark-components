"use client";

import { useQuarkMessages } from "@pcl/quark-ui";
import { Empty, Flex, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { filterHistory, historySentence, type HistoryEntry } from "./history.js";

export type HistoryRecordProps = {
  entries: readonly HistoryEntry[];
  recordKind: string;
  recordId: string;
  /** Default: the language's "History". */
  title?: string;
};

export function HistoryRecord({ entries, recordKind, recordId, title }: HistoryRecordProps) {
  const words = useQuarkMessages().history;
  const heading = title ?? words.recordTitle;
  const rows = filterHistory(entries, { recordKind, recordId });
  return (
    <Flex vertical gap={8} aria-label={heading}>
      <Typography.Text strong>{heading}</Typography.Text>
      {rows.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={words.empty} />
      ) : (
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          {rows.map((entry) => (
            <li key={entry.id}>
              <Flex wrap gap={8} align="center">
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {dayjs(entry.at).format(words.dateFormat)}
                </Typography.Text>
                {/* The override tag is rendered beside the time. */}
                {entry.override ? <Tag color="warning">{words.override}</Tag> : null}
              </Flex>
              <div>{historySentence(entry, words)}</div>
              {typeof entry.actor === "object" && entry.actor.grant ? (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {words.grant(entry.actor.grant)}
                </Typography.Text>
              ) : null}
              {entry.reason ? (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {words.reason(entry.reason)}
                </Typography.Text>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </Flex>
  );
}
