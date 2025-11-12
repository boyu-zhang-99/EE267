#include "OrientationMath.h"

/** TODO: see documentation in header file */
double computeAccPitch(double acc[3]) {

  if (acc[1] >= 0)
    return -atan2(acc[2], sqrt(acc[0]*acc[0]+acc[1]*acc[1])) * (180/PI);
  else
    return -atan2(acc[2], -sqrt(acc[0]*acc[0]+acc[1]*acc[1])) * (180/PI);

}

/** TODO: see documentation in header file */
double computeAccRoll(double acc[3]) {

  return -atan2(-acc[0],acc[1]) * (180/PI);

}

/** TODO: see documentation in header file */
double computeFlatlandRollGyr(double flatlandRollGyrPrev, double gyr[3], double deltaT) {

  return flatlandRollGyrPrev + gyr[2] * deltaT;

}

/** TODO: see documentation in header file */
double computeFlatlandRollAcc(double acc[3]) {

  return atan2(acc[0],acc[1]) * (180/PI);

}

/** TODO: see documentation in header file */
double computeFlatlandRollComp(double flatlandRollCompPrev, double gyr[3], double flatlandRollAcc, double deltaT, double alpha) {

  return alpha * computeFlatlandRollGyr(flatlandRollCompPrev, gyr, deltaT) + (1-alpha)*flatlandRollAcc;

}


/** TODO: see documentation in header file */
void updateQuaternionGyr(Quaternion& q, double gyr[3], double deltaT) {
  // q is the previous quaternion estimate
  // update it to be the new quaternion estimate
  double angle_norm = sqrt(gyr[0]*gyr[0]+gyr[1]*gyr[1]+gyr[2]*gyr[2]);
  double angle = deltaT * angle_norm; 

  if (angle_norm > 1e-8)
  {
    Quaternion q_delta; 
    q_delta.setFromAngleAxis(angle, gyr[0]/angle_norm, gyr[1]/angle_norm, gyr[2]/angle_norm).normalize();
    q = q.multiply(q, q_delta).normalize(); 
  }
}


/** TODO: see documentation in header file */
void updateQuaternionComp(Quaternion& q, double gyr[3], double acc[3], double deltaT, double alpha) {
  // q is the previous quaternion estimate
  // update it to be the new quaternion estimate
  Quaternion q_gyr = q; 
  updateQuaternionGyr(q_gyr, gyr, deltaT);
  
  Quaternion q_a;
  q_a.setFromAngleAxis(180, acc[0], acc[1], acc[2]).normalize();

  q_a = q_a.rotate(q_gyr).normalize(); 

  double phi = acos(q_a.q[2]) * (180/PI); 

  double n_x = -q_a.q[3]; 
  double n_y = 0; 
  double n_z = q_a.q[1]; 

  double n_norm = sqrt(n_x*n_x + n_y*n_y + n_z*n_z); 

  if (n_norm > 1e-8)
  {
    Quaternion comp; 
    comp.setFromAngleAxis((1-alpha)*phi, n_x/n_norm, n_y/n_norm, n_z/n_norm).normalize(); 
    q = comp.multiply(comp, q_gyr).normalize(); 
  }  
}
