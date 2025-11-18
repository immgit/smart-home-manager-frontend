'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Container,
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  Divider,
  Chip,
} from '@mui/material';
import { Send, SmartToy } from '@mui/icons-material';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import type { User } from '@/lib/types';

interface Message {
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  success?: boolean;
  actions?: string[];
}

export default function AIControlPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [command, setCommand] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const exampleCommands = [
    'Turn on living room lights',
    'Set AC to 24 degrees',
    'Turn off all lights',
    'Set bedroom light to 50% brightness',
    'Switch AC to cool mode',
  ];

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    loadUser();
  }, [router]);

  const loadUser = async () => {
    try {
      const userData = await api.getCurrentUser();
      setUser(userData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user!');
      if (err instanceof Error && err.message.includes('401')) {
        router.push('/login');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    const userMessage: Message = {
      type: 'user',
      content: command,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setCommand('');
    setLoading(true);
    setError('');

    try {
      const response = await api.sendAICommand(command);
      
      const assistantMessage: Message = {
        type: 'assistant',
        content: response.message,
        timestamp: new Date(),
        success: response.success,
        actions: response.actions,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process command');
      
      const errorMessage: Message = {
        type: 'assistant',
        content: 'Sorry, I encountered an error processing your command.',
        timestamp: new Date(),
        success: false,
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setCommand(example);
  };

  return (
    <Box>
      <Header user={user || undefined} />
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          AI Assistant
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          Use natural language to control your smart home devices
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Example Commands */}
        <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            Example Commands:
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={1}>
            {exampleCommands.map((example, index) => (
              <Chip
                key={index}
                label={example}
                onClick={() => handleExampleClick(example)}
                clickable
                size="small"
              />
            ))}
          </Box>
        </Paper>

        {/* Message History */}
        <Paper elevation={3} sx={{ mb: 3, maxHeight: '400px', overflow: 'auto' }}>
          {messages.length === 0 ? (
            <Box p={4} textAlign="center">
              <SmartToy sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
              <Typography color="text.secondary">
                Start a conversation by typing a command below
              </Typography>
            </Box>
          ) : (
            <List>
              {messages.map((message, index) => (
                <Box key={index}>
                  <ListItem
                    sx={{
                      bgcolor: message.type === 'user' ? 'primary.light' : 'grey.100',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                    }}
                  >
                    <Box display="flex" width="100%" justifyContent="space-between" mb={1}>
                      <Typography variant="caption" fontWeight="bold">
                        {message.type === 'user' ? 'You' : 'AI Assistant'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {message.timestamp.toLocaleTimeString()}
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      {message.content}
                    </Typography>
                    {message.actions && message.actions.length > 0 && (
                      <Box display="flex" flexWrap="wrap" gap={0.5}>
                        {message.actions.map((action, idx) => (
                          <Chip
                            key={idx}
                            label={action}
                            size="small"
                            color={message.success ? 'success' : 'error'}
                          />
                        ))}
                      </Box>
                    )}
                  </ListItem>
                  {index < messages.length - 1 && <Divider />}
                </Box>
              ))}
            </List>
          )}
        </Paper>

        {/* Command Input */}
        <Paper elevation={3} sx={{ p: 2 }}>
          <Box component="form" onSubmit={handleSubmit} display="flex" gap={1}>
            <TextField
              fullWidth
              placeholder="Type your command... (e.g., 'Turn on bedroom lights')"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              disabled={loading}
              autoFocus
            />
            <Button
              type="submit"
              variant="contained"
              endIcon={loading ? <CircularProgress size={20} /> : <Send />}
              disabled={loading || !command.trim()}
            >
              Send
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

