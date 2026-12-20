import { BrandMarkComponent } from 'src/app/shared/components/brand-mark/brand-mark.component';
import { Component, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators  } from '@angular/forms';
import { IonContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonInput, IonInputPasswordToggle, AlertController, LoadingController } from '@ionic/angular/standalone';
import { Route, Router, RouterModule } from '@angular/router';
import { Auth } from 'src/app/core/services/auth';
import { ErrorMessagesComponent } from 'src/app/shared/components/error-messages/error-messages.component';
import { take, timeout, TimeoutError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { codeEmail } from 'src/app/core/stores/auth.store';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [BrandMarkComponent, CommonModule, FormsModule, ReactiveFormsModule, RouterModule, ErrorMessagesComponent, IonContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonInput, IonInputPasswordToggle]
})
export class LoginPage implements OnInit {
  loginForm: FormGroup;
  loading = signal(false);

  constructor(private fb: FormBuilder, private authService: Auth, private alertCtrl: AlertController, private router: Router, private loadingCtrl: LoadingController) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email, Validators.pattern('.+@[A-Za-z]+[.][A-Za-z]+(?:\.[A-Za-z]{2,})*'), Validators.maxLength(254)]],
      password: ['', [Validators.required]]
    });
  }

  ngOnInit() {
  }

  getControl(name: string): AbstractControl {
    return this.loginForm.controls[name];
  }

  //Eventos
  async onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const userData = this.loginForm.value;

    this.loading.set(true);

    const isLoggingIn = await this.loadingCtrl.create({
        message: 'Iniciando sesión...',
        spinner: 'crescent'
    });
    await isLoggingIn.present();

    this.authService.login(userData).pipe(timeout(15000)).subscribe({
      next: async (response) => {
        //const email = userData.email;
        codeEmail.set(userData.email);
        await isLoggingIn.dismiss();
        const result = await this.loginAlert("Inicio de sesión exitoso!", response.msg);
        /*if (result === 'confirm') {
          this.router.navigate(['auth/verify-code'], { state: { email } });
        }*/
        if (result === 'confirm') {
          this.router.navigate(['auth/verify-code']);
        }
      },
      error: async (error: HttpErrorResponse | TimeoutError) => {
        await isLoggingIn.dismiss();
        if (error instanceof TimeoutError) {
          this.onSubmit();
          return;
        }

        const httpError = error as HttpErrorResponse;
        const msg = httpError.error?.msg || 'Ha ocurrido un error';

        if (httpError.error?.data?.unverified) {
          this.unverifiedAlert(msg, userData.email);
          return;
        }

        this.loginAlert("Ups!", msg);
        this.loading.set(false);
      },
    });
  }

  async unverifiedAlert(msg: string, email: string) {
    this.loading.set(false);
    const alert = await this.alertCtrl.create({
      header: 'Cuenta sin activar',
      message: msg,
      backdropDismiss: false,
      buttons: [
        { text: 'Cerrar', role: 'cancel' },
        {
          text: 'Reenviar correo',
          handler: () => this.resendActivation(email)
        }
      ],
    });

    await alert.present();
  }

  resendActivation(email: string) {
    this.authService.resendActivation(email).pipe(timeout(15000), take(1)).subscribe({
      next: (response) => this.loginAlert('Listo', response.msg),
      error: (error: HttpErrorResponse | TimeoutError) => {
        const msg = error instanceof TimeoutError
          ? 'Tardó demasiado, intenta de nuevo.'
          : (error as HttpErrorResponse).error?.msg || 'No se pudo reenviar el correo.';
        this.loginAlert('Ups!', msg);
      }
    });
  }

  async loginAlert(title: string, msg: any): Promise<'confirm' | undefined> {
    this.loading.set(false);
    const alert = await this.alertCtrl.create({
      header: title,
      message: msg,
      backdropDismiss: false,
      buttons: [
        {
          text: 'Aceptar',
          role: 'confirm',
        },
      ],
    });

    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role as 'confirm' | undefined;
  }
}
