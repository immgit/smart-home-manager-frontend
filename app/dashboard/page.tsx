'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Container,
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  ElectricBolt,
  TrendingUp,
  TrendingDown,
  Balance,
} from '@mui/icons-material';
import Header from '@/components/Header';
import EnergyChart from '@/components/EnergyChart';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import type { User, EnergyCurrent, EnergyReading } from '@/lib/types';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [energyCurrent, setEnergyCurrent] = useState<EnergyCurrent | null>(null);
  const [energyHistory, setEnergyHistory] = useState<EnergyReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    loadData();
    
    // Poll for updates every 10 seconds
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, [router]);

  const loadData = async () => {
    try {
      const [userData, currentData, historyData] = await Promise.all([
        api.getCurrentUser(),
        api.getCurrentEnergy(),
        api.getEnergyHistory('day'),
      ]);
      
      setUser(userData);
      setEnergyCurrent(currentData);
      setEnergyHistory(historyData.readings);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
      if (err instanceof Error && err.message.includes('401')) {
        router.push('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Header user={user || undefined} />
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Energy Overview Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <TrendingUp color="success" sx={{ mr: 1 }} />
                  <Typography color="text.secondary" variant="body2">
                    Production
                  </Typography>
                </Box>
                <Typography variant="h4">
                  {energyCurrent?.production_kw.toFixed(2) || '0.00'} kW
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <TrendingDown color="error" sx={{ mr: 1 }} />
                  <Typography color="text.secondary" variant="body2">
                    Consumption
                  </Typography>
                </Box>
                <Typography variant="h4">
                  {energyCurrent?.consumption_kw.toFixed(2) || '0.00'} kW
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <Balance color={energyCurrent && energyCurrent.balance_kw >= 0 ? 'success' : 'warning'} sx={{ mr: 1 }} />
                  <Typography color="text.secondary" variant="body2">
                    Balance
                  </Typography>
                </Box>
                <Typography variant="h4" color={energyCurrent && energyCurrent.balance_kw >= 0 ? 'success.main' : 'warning.main'}>
                  {energyCurrent?.balance_kw.toFixed(2) || '0.00'} kW
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {energyCurrent && energyCurrent.balance_kw >= 0 ? 'Surplus' : 'Deficit'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Energy Chart */}
        {energyHistory.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <EnergyChart readings={energyHistory} />
          </Box>
        )}

        {/* Device Status Cards */}
        <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
          Quick Actions
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Devices
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Control your smart home devices
                </Typography>
                <Typography
                  variant="button"
                  color="primary"
                  sx={{ cursor: 'pointer' }}
                  onClick={() => router.push('/devices')}
                >
                  Manage Devices →
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  AI Control
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Use voice commands to control your home
                </Typography>
                <Typography
                  variant="button"
                  color="primary"
                  sx={{ cursor: 'pointer' }}
                  onClick={() => router.push('/ai-control')}
                >
                  Open AI Assistant →
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

