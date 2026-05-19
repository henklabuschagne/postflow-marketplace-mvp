/**
 * PostFlow Mock API — Messaging Controller
 *
 * .NET equivalent: MessagingController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class MessagingController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/messaging/chats              → getChats()
 *   GET    /api/messaging/messages/:chatId   → getMessagesByChat(chatId)
 *   POST   /api/messaging/messages           → sendMessage(data)
 *   POST   /api/messaging/chats              → createChat(data)
 *   PUT    /api/messaging/chats/:id          → updateChat(id, data)
 *   PUT    /api/messaging/messages            → setMessages(messages)
 *   PUT    /api/messaging/messages/:id       → updateMessage(id, updates)
 *   POST   /api/messaging/messages/add       → addMessage(message)
 */

import { appStore } from '../appStore';
import type { ApiResult } from './types';
import type { Message, Chat } from '../../types/messaging.types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
} from './config';

// ─── GET /api/messaging/chats ──────────────────────────────────────

export async function getChats(): Promise<ApiResult<Chat[]>> {
  return apiCall('GET /api/messaging/chats', '/messaging/chats', () => {
    return successResponse(appStore.chats);
  });
}

// ─── GET /api/messaging/messages/:chatId ───────────────────────────

export async function getMessagesByChat(chatId: string): Promise<ApiResult<Message[]>> {
  return apiCall(`GET /api/messaging/messages/${chatId}`, `/messaging/messages/${chatId}`, () => {
    return successResponse(appStore.getMessagesByChat(chatId));
  });
}

// ─── POST /api/messaging/messages ──────────────────────────────────

export interface SendMessagePayload {
  chatId: string;
  content: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  type?: Message['type'];
  taskAction?: Message['taskAction'];
  approvalAction?: Message['approvalAction'];
  deadlineAction?: Message['deadlineAction'];
  commentLinkAction?: Message['commentLinkAction'];
  replyTo?: string;
  mentions?: string[];
}

export async function sendMessage(data: SendMessagePayload): Promise<ApiResult<Message>> {
  return apiCall('POST /api/messaging/messages', '/messaging/messages', () => {
    const message: Message = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      chatId: data.chatId,
      senderId: data.senderId,
      senderName: data.senderName,
      senderAvatar: data.senderAvatar,
      content: data.content,
      type: data.type || 'text',
      taskAction: data.taskAction,
      approvalAction: data.approvalAction,
      deadlineAction: data.deadlineAction,
      commentLinkAction: data.commentLinkAction,
      replyTo: data.replyTo,
      mentions: data.mentions,
      readBy: [data.senderId],
      createdAt: new Date().toISOString(),
    };
    appStore.addMessage(message);
    return successResponse(message, 201);
  }, { method: 'POST', body: data });
}

// ─── PUT /api/messaging/messages ───────────────────────────────────

export async function setMessages(messages: Message[]): Promise<ApiResult<{ updated: boolean }>> {
  return apiCall('PUT /api/messaging/messages', '/messaging/messages', () => {
    appStore.setMessages(messages);
    return successResponse({ updated: true });
  }, { method: 'PUT', body: messages });
}

// ─── POST /api/messaging/chats ─────────────────────────────────────

export async function createChat(chat: Chat): Promise<ApiResult<Chat>> {
  return apiCall('POST /api/messaging/chats', '/messaging/chats', () => {
    appStore.addChat(chat);
    return successResponse(chat, 201);
  }, { method: 'POST', body: chat });
}

// ─── PUT /api/messaging/chats/:id ──────────────────────────────────

export async function updateChat(
  chatId: string,
  updates: Partial<Chat>
): Promise<ApiResult<Chat>> {
  return apiCall(`PUT /api/messaging/chats/${chatId}`, `/messaging/chats/${chatId}`, () => {
    appStore.updateChat(chatId, updates);
    const updated = appStore.chats.find(c => c.id === chatId);
    if (!updated) return notFoundResponse('Chat', chatId);
    return successResponse(updated);
  }, { method: 'PUT', body: updates });
}

// ─── PUT /api/messaging/messages/:id ───────────────────────────────

export async function updateMessage(
  messageId: string,
  updates: Partial<Message>
): Promise<ApiResult<Message>> {
  return apiCall(`PUT /api/messaging/messages/${messageId}`, `/messaging/messages/${messageId}`, () => {
    const updated = appStore.updateMessage(messageId, updates);
    if (!updated) return notFoundResponse('Message', messageId);
    return successResponse(updated);
  }, { method: 'PUT', body: updates });
}

// ─── POST /api/messaging/messages/add ──────────────────────────────
// Adds a pre-constructed message (from slash commands) directly to the store.

export async function addMessage(message: Message): Promise<ApiResult<Message>> {
  return apiCall('POST /api/messaging/messages/add', '/messaging/messages/add', () => {
    appStore.addMessage(message);
    return successResponse(message, 201);
  }, { method: 'POST', body: message });
}