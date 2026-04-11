"use client";

import { useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRelativeDate } from "@/lib/utils";
import { api } from "@/lib/trpc";
import type { ActivityViewModel } from "@/types/view-models";

export function CommentThread({
  activity
}: {
  activity: ActivityViewModel;
}) {
  const [content, setContent] = useState("");
  const utils = api.useUtils();
  const createComment = api.comment.create.useMutation({
    onSuccess: async () => {
      setContent("");
      await utils.activity.list.invalidate();
      await utils.comment.invalidate();
    }
  });
  const deleteComment = api.comment.delete.useMutation({
    onSuccess: async () => {
      await utils.activity.list.invalidate();
      await utils.comment.invalidate();
    }
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-medium">Comments</p>
          <p className="text-xs text-muted-foreground">Use `@name` or `@emailprefix` for mentions</p>
        </div>
        <div className="flex gap-2">
          <Input value={content} onChange={(event) => setContent(event.target.value)} placeholder="Add a comment" />
          <Button onClick={() => createComment.mutate({ activityId: activity.id, content })} disabled={!content.trim() || createComment.isPending}>
            Post
          </Button>
        </div>
      </div>
      <div className="space-y-3">
        {activity.comments.length ? (
          activity.comments.map((comment) => (
            <div key={comment.id} className="rounded-2xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar alt={comment.author.name} fallback={comment.author.name} src={comment.author.avatarUrl} />
                  <div>
                    <p className="font-medium">{comment.author.name}</p>
                    <p className="text-xs text-muted-foreground">{formatRelativeDate(comment.createdAt)}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => deleteComment.mutate({ id: comment.id })}>
                  Delete
                </Button>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm">{comment.content}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No comments yet.</p>
        )}
      </div>
    </div>
  );
}
