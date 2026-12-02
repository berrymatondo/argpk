'use client'

import { useState } from 'react'
import { Save, User, Building, Bell, Shield, Check, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'

export default function ParametresPage() {
  const [profile, setProfile] = useState({
    prenom: 'Marie',
    nom: 'Kabongo',
    email: 'marie.kabongo@argpk.cd',
    telephone: '+243 81 234 5678',
    fonction: 'Agent d\'instruction'
  })

  const [notifications, setNotifications] = useState({
    email: true,
    sms: false,
    expiration: true,
    nouveauDossier: true
  })

  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  })

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })

  const [saving, setSaving] = useState(false)
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)

  const handleSaveProfile = async () => {
    setSaving(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    setSaving(false)
    toast.success('Profil enregistre', {
      description: 'Vos informations ont ete mises a jour avec succes.'
    })
  }

  const handleSaveNotifications = async () => {
    setSaving(true)
    await new Promise(resolve => setTimeout(resolve, 500))
    setSaving(false)
    toast.success('Preferences enregistrees', {
      description: 'Vos preferences de notification ont ete mises a jour.'
    })
  }

  const handleChangePassword = () => {
    if (!passwords.current) {
      toast.error('Erreur', { description: 'Veuillez entrer votre mot de passe actuel.' })
      return
    }
    if (!passwords.new) {
      toast.error('Erreur', { description: 'Veuillez entrer un nouveau mot de passe.' })
      return
    }
    if (passwords.new.length < 8) {
      toast.error('Erreur', { description: 'Le mot de passe doit contenir au moins 8 caracteres.' })
      return
    }
    if (passwords.new !== passwords.confirm) {
      toast.error('Erreur', { description: 'Les mots de passe ne correspondent pas.' })
      return
    }
    setPasswordDialogOpen(true)
  }

  const handleConfirmPasswordChange = async () => {
    setPasswordDialogOpen(false)
    setSaving(true)
    await new Promise(resolve => setTimeout(resolve, 1000))
    setSaving(false)
    setPasswords({ current: '', new: '', confirm: '' })
    toast.success('Mot de passe modifie', {
      description: 'Votre mot de passe a ete change avec succes.'
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Parametres</h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Configuration de votre compte et de l&apos;application
        </p>
      </div>

      <Tabs defaultValue="profil" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="profil" className="gap-1.5 text-xs sm:text-sm px-2 sm:px-3">
            <User className="h-4 w-4" />
            <span className="hidden xs:inline">Profil</span>
          </TabsTrigger>
          <TabsTrigger value="organisation" className="gap-1.5 text-xs sm:text-sm px-2 sm:px-3">
            <Building className="h-4 w-4" />
            <span className="hidden xs:inline">Organisation</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5 text-xs sm:text-sm px-2 sm:px-3">
            <Bell className="h-4 w-4" />
            <span className="hidden xs:inline">Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="securite" className="gap-1.5 text-xs sm:text-sm px-2 sm:px-3">
            <Shield className="h-4 w-4" />
            <span className="hidden xs:inline">Securite</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profil">
          <Card>
            <CardHeader>
              <CardTitle>Informations personnelles</CardTitle>
              <CardDescription>
                Mettez a jour vos informations de profil
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="prenom">Prenom</Label>
                  <Input 
                    id="prenom" 
                    value={profile.prenom}
                    onChange={(e) => setProfile({ ...profile, prenom: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nom">Nom</Label>
                  <Input 
                    id="nom" 
                    value={profile.nom}
                    onChange={(e) => setProfile({ ...profile, nom: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="telephone">Telephone</Label>
                <Input 
                  id="telephone" 
                  value={profile.telephone}
                  onChange={(e) => setProfile({ ...profile, telephone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fonction">Fonction</Label>
                <Input 
                  id="fonction" 
                  value={profile.fonction}
                  onChange={(e) => setProfile({ ...profile, fonction: e.target.value })}
                />
              </div>
              <Button onClick={handleSaveProfile} disabled={saving}>
                {saving ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Enregistrer
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="organisation">
          <Card>
            <CardHeader>
              <CardTitle>Informations de l&apos;organisation</CardTitle>
              <CardDescription>
                Details de l&apos;ARGPK
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="org-nom">Nom de l&apos;organisation</Label>
                <Input id="org-nom" defaultValue="ARGPK - Autorite de Regulation de la Publicite de Kinshasa" disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="org-adresse">Adresse</Label>
                <Input id="org-adresse" defaultValue="Boulevard du 30 Juin, Gombe, Kinshasa" disabled />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="org-tel">Telephone</Label>
                  <Input id="org-tel" defaultValue="+243 81 000 0000" disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-email">Email</Label>
                  <Input id="org-email" defaultValue="contact@argpk.cd" disabled />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Ces informations sont gerees par l&apos;administrateur systeme.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Preferences de notification</CardTitle>
              <CardDescription>
                Configurez comment vous souhaitez etre notifie
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Notifications par email</Label>
                  <p className="text-sm text-muted-foreground">
                    Recevoir les notifications par email
                  </p>
                </div>
                <Switch
                  checked={notifications.email}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, email: checked })
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Notifications SMS</Label>
                  <p className="text-sm text-muted-foreground">
                    Recevoir les notifications par SMS
                  </p>
                </div>
                <Switch
                  checked={notifications.sms}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, sms: checked })
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Alertes d&apos;expiration</Label>
                  <p className="text-sm text-muted-foreground">
                    Etre notifie avant l&apos;expiration des autorisations
                  </p>
                </div>
                <Switch
                  checked={notifications.expiration}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, expiration: checked })
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Nouveaux dossiers</Label>
                  <p className="text-sm text-muted-foreground">
                    Etre notifie lors de l&apos;arrivee de nouveaux dossiers
                  </p>
                </div>
                <Switch
                  checked={notifications.nouveauDossier}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, nouveauDossier: checked })
                  }
                />
              </div>
              <Button onClick={handleSaveNotifications} disabled={saving}>
                {saving ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Enregistrer les preferences
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="securite">
          <Card>
            <CardHeader>
              <CardTitle>Securite du compte</CardTitle>
              <CardDescription>
                Gerez la securite de votre compte
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Mot de passe actuel</Label>
                <div className="relative">
                  <Input 
                    id="current-password" 
                    type={showPasswords.current ? 'text' : 'password'}
                    value={passwords.current}
                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                  >
                    {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">Nouveau mot de passe</Label>
                <div className="relative">
                  <Input 
                    id="new-password" 
                    type={showPasswords.new ? 'text' : 'password'}
                    value={passwords.new}
                    onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                  >
                    {showPasswords.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Le mot de passe doit contenir au moins 8 caracteres
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
                <div className="relative">
                  <Input 
                    id="confirm-password" 
                    type={showPasswords.confirm ? 'text' : 'password'}
                    value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                  >
                    {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <Button onClick={handleChangePassword} disabled={saving}>
                {saving ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                    Modification...
                  </>
                ) : (
                  <>
                    <Shield className="mr-2 h-4 w-4" />
                    Modifier le mot de passe
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer le changement de mot de passe</AlertDialogTitle>
            <AlertDialogDescription>
              Etes-vous sur de vouloir modifier votre mot de passe ? Vous devrez vous reconnecter avec votre nouveau mot de passe.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPasswordChange}>
              Confirmer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
