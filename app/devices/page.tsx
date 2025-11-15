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
  Switch,
  Slider,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
} from '@mui/material';
import { Lightbulb, AcUnit, WbSunny } from '@mui/icons-material';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import type { User, Device, HueLight, DaikinStatus } from '@/lib/types';

export default function DevicesPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [hueLights, setHueLights] = useState<HueLight[]>([]);
  const [daikinStatus, setDaikinStatus] = useState<DaikinStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    loadData();
  }, [router]);

  const loadData = async () => {
    try {
      const [userData, devicesData, hueLightsData, daikinData] = await Promise.all([
        api.getCurrentUser(),
        api.getDevices(),
        api.getHueLights(),
        api.getDaikinStatus(),
      ]);
      
      setUser(userData);
      setDevices(devicesData);
      setHueLights(hueLightsData.lights);
      setDaikinStatus(daikinData);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  const handleLightToggle = async (lightId: number, on: boolean) => {
    try {
      await api.controlHueLight(lightId, { on });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to control light');
    }
  };

  const handleLightBrightness = async (lightId: number, brightness: number) => {
    try {
      await api.controlHueLight(lightId, { brightness, on: true });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set brightness');
    }
  };

  const handleACToggle = async (power: boolean) => {
    try {
      await api.controlDaikin({ power });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to control AC');
    }
  };

  const handleACTemperature = async (temperature: number) => {
    try {
      await api.controlDaikin({ temperature });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set temperature');
    }
  };

  const handleACMode = async (mode: string) => {
    try {
      await api.controlDaikin({ mode });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set mode');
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
        <Typography variant="h4" gutterBottom>
          Device Management
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Philips Hue Lights */}
        <Typography variant="h5" gutterBottom sx={{ mt: 3 }}>
          Philips Hue Lights
        </Typography>
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {hueLights.map((light) => (
            <Grid item xs={12} md={6} key={light.id}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                    <Box display="flex" alignItems="center">
                      <Lightbulb sx={{ mr: 1 }} color={light.on ? 'primary' : 'disabled'} />
                      <Typography variant="h6">{light.name}</Typography>
                    </Box>
                    <Box>
                      <Chip
                        label={light.reachable ? 'Online' : 'Offline'}
                        color={light.reachable ? 'success' : 'error'}
                        size="small"
                      />
                      <Switch
                        checked={light.on}
                        onChange={(e) => handleLightToggle(light.id, e.target.checked)}
                        disabled={!light.reachable}
                      />
                    </Box>
                  </Box>
                  {light.on && (
                    <Box>
                      <Typography gutterBottom>Brightness: {Math.round((light.brightness / 254) * 100)}%</Typography>
                      <Slider
                        value={light.brightness}
                        min={0}
                        max={254}
                        onChange={(_, value) => handleLightBrightness(light.id, value as number)}
                        disabled={!light.reachable}
                      />
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Daikin AC */}
        <Typography variant="h5" gutterBottom sx={{ mt: 3 }}>
          Daikin Air Conditioner
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                  <Box display="flex" alignItems="center">
                    <AcUnit sx={{ mr: 1 }} color={daikinStatus?.power === 'on' ? 'primary' : 'disabled'} />
                    <Typography variant="h6">Main AC</Typography>
                  </Box>
                  <Box>
                    <Chip
                      label={daikinStatus?.connected ? 'Online' : 'Offline'}
                      color={daikinStatus?.connected ? 'success' : 'error'}
                      size="small"
                    />
                    <Switch
                      checked={daikinStatus?.power === 'on'}
                      onChange={(e) => handleACToggle(e.target.checked)}
                      disabled={!daikinStatus?.connected}
                    />
                  </Box>
                </Box>

                {daikinStatus?.power === 'on' && (
                  <Box>
                    <Box mb={3}>
                      <Typography gutterBottom>
                        Temperature: {daikinStatus.temperature}°C
                      </Typography>
                      <Slider
                        value={daikinStatus.temperature}
                        min={18}
                        max={30}
                        marks
                        step={1}
                        valueLabelDisplay="on"
                        onChange={(_, value) => handleACTemperature(value as number)}
                        disabled={!daikinStatus?.connected}
                      />
                    </Box>

                    <FormControl fullWidth>
                      <InputLabel>Mode</InputLabel>
                      <Select
                        value={daikinStatus.mode}
                        label="Mode"
                        onChange={(e) => handleACMode(e.target.value)}
                      >
                        <MenuItem value="cool">Cool</MenuItem>
                        <MenuItem value="heat">Heat</MenuItem>
                        <MenuItem value="fan">Fan</MenuItem>
                        <MenuItem value="auto">Auto</MenuItem>
                        <MenuItem value="dry">Dry</MenuItem>
                      </Select>
                    </FormControl>

                    <Box mt={2}>
                      <Typography variant="body2" color="text.secondary">
                        Inside Temperature: {daikinStatus.inside_temperature}°C
                      </Typography>
                      {daikinStatus.outside_temperature && (
                        <Typography variant="body2" color="text.secondary">
                          Outside Temperature: {daikinStatus.outside_temperature}°C
                        </Typography>
                      )}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Solar Inverter (Read-only) */}
        <Typography variant="h5" gutterBottom sx={{ mt: 3 }}>
          Solar Inverter
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <WbSunny sx={{ mr: 1 }} color="warning" />
                  <Typography variant="h6">Solar Production</Typography>
                  <Chip label="Read-Only" size="small" sx={{ ml: 2 }} />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Solar inverter data is available on the dashboard. This device cannot be controlled directly.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

