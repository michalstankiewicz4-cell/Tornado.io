/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, add, vec2, smoothstep, vec3, normalize, float, vec4, max, clamp, If, mul, fract, abs, log2, mix, sub, dot, min, ivec2, pow, sqrt, exp, div, reflect, Loop, Break } from 'three/tsl';
import { uO, uPix, uRt_l, uTm, uD_l, uRn_l, lind, uDe_f, uRes, uK_l, uKs, uSc_s, uCh, uOv, uOr_l, uD_s } from '../dane.js';
import { vn } from './szum.js';
import { sunSh } from './swiatlo.js';
import { sunT, irr, air, irr0, PI } from './atmosfera.js';
import { iu, inn, hgt } from './teren.js';
import { hs } from './kafelki.js';
import { kam } from './rzeki.js';


export const smg = /*@__PURE__*/ Fn( ( [ p, fp ] ) => {

	return add( .5, vn( p.mul( vec2( .09, .8 ) ) ).sub( .5 ).mul( .62 ) ).add( vn( p.mul( vec2( .30, 2.4 ) ).add( 7. ) ).sub( .5 ).mul( .52 ).mul( smoothstep( .45, .12, fp ) ) ).add( vn( p.mul( vec2( .95, 7. ) ).add( 3. ) ).sub( .5 ).mul( .42 ).mul( smoothstep( .16, .04, fp ) ) ).add( vn( p.mul( vec2( 3.2, 19. ) ) ).sub( .5 ).mul( .30 ).mul( smoothstep( .06, .015, fp ) ) );

}, { p: 'vec2', fp: 'float', return: 'float' } );

export const rzekF = /*@__PURE__*/ Fn( ( [ vP, vL, a, l, px, sc, w ] ) => {

	const d = vec3( normalize( vP.sub( uO ) ) ).toVar();
	const fp = float( vL.mul( uPix ) ).toVar();
	const t = vec4( uRt_l( vec2( a.y, 0. ), 0. ) ).toVar();
	const tb = float( max( t.z, 0. ) ).toVar(), lk = float( clamp( t.z.negate(), 0., 1. ) ).toVar();
	const fa = float( smoothstep( .5, .95, a.w ) ).toVar();

	If( vL.greaterThan( clamp( t.y.mul( 165. ), 260., 1500. ) ).and( a.w.lessThan( .5 ) ).or( vL.greaterThan( 1500. ) ), () => {

		return vec4( 0., 0., 0., - 1. );

	} );

	/* nurt: dwie fazy przesuwane wzdluz rzeki, zeby wzor sie nie rozciagal */

	const v = float( add( .7, mul( 2.6, tb ) ) ).toVar();
	const T = float( 1.6 ).toVar();
	const k0 = float( fract( uTm.div( T ) ) ).toVar(), k1 = float( fract( uTm.div( T ).add( .5 ) ) ).toVar(), wf = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
	const u = vec2( a.y, a.x ).toVar();
	const ua = vec2( u.sub( vec2( v.mul( T ).mul( k0.sub( .5 ) ), 0. ) ) ).toVar(), ub = vec2( u.sub( vec2( v.mul( T ).mul( k1.sub( .5 ) ), 0. ) ).add( vec2( 3.7, 1.9 ) ) ).toVar();
	const ld = float( max( log2( fp.mul( 430. ) ), 0. ) ).toVar();
	const ga = vec2( uD_l( ua.div( vec2( 4.6, 3.1 ) ), 3., max( ld.sub( 2.2 ), 0. ) ).rg.mul( 2. ).sub( 1. ).add( mul( .7, uD_l( ua.yx.div( vec2( 1.1, 1.7 ) ), 3., max( ld.sub( .9 ), 0. ) ).rg.mul( 2. ).sub( 1. ) ) ) ).toVar(), gb = vec2( uD_l( ub.div( vec2( 4.6, 3.1 ) ), 3., max( ld.sub( 2.2 ), 0. ) ).rg.mul( 2. ).sub( 1. ).add( mul( .7, uD_l( ub.yx.div( vec2( 1.1, 1.7 ) ), 3., max( ld.sub( .9 ), 0. ) ).rg.mul( 2. ).sub( 1. ) ) ) ).toVar();
	const gl = vec2( mix( ga, gb, wf ).mul( sub( .05, mul( .022, lk ) ).add( mul( .30, tb ) ) ) ).toVar();
	const e1 = vec2( uRn_l( vP.xy.add( vec2( .8, 0. ) ), 0. ).xy ).toVar(), e2 = vec2( uRn_l( vP.xy.add( vec2( 0., .8 ) ), 0. ).xy ).toVar(), e0 = vec2( uRn_l( vP.xy, 0. ).xy ).toVar();
	const dir = vec2( vec2( e1.y.sub( e0.y ), e2.y.sub( e0.y ) ).div( .8 ) ).toVar();

	If( abs( e0.x ).greaterThan( 58. ).or( dot( dir, dir ).greaterThan( 4. ) ), () => {

		const q1 = vec2( uRn_l( vP.xy.add( vec2( .8, 0. ) ), 0. ).zw ).toVar(), q2 = vec2( uRn_l( vP.xy.add( vec2( 0., .8 ) ), 0. ).zw ).toVar(), q0 = vec2( uRn_l( vP.xy, 0. ).zw ).toVar();
		dir.assign( vec2( q1.y.sub( q0.y ), q2.y.sub( q0.y ) ).div( .8 ) );

	} );

	dir.assign( normalize( dir.add( vec2( 1e-5, 0. ) ) ) );
	const g = vec2( dir.mul( gl.x ).add( vec2( dir.y.negate(), dir.x ).mul( gl.y ) ) ).toVar();
	const ds = float( lind( uDe_f( px, 0 ).r ) ).toVar();
	const th = float( max( ds.sub( w ).mul( vL ).div( w ), 0. ) ).toVar();
	const so = vec2( sc.add( vec2( g.x, g.y.negate() ).mul( min( th.mul( .06 ), 1. ) ).mul( .10 ).div( max( vL.mul( .06 ), 1. ) ) ) ).toVar();
	const d2 = float( lind( uDe_f( ivec2( clamp( so, vec2( 0. ), vec2( .9999 ) ).mul( uRes ) ), 0 ).r ) ).toVar();

	If( d2.lessThan( w ), () => {

		so.assign( sc );
		d2.assign( ds );

	} );

	th.assign( max( d2.sub( w ).mul( vL ).div( w ), 0. ) );
	const dep = float( min( th.mul( max( d.z.negate(), .06 ) ), 14. ) ).toVar();
	const sh = float( sunSh( vP.add( vec3( 0., 0., 1.5 ) ) ) ).toVar();
	const Es = vec3( sunT( vP.z ).mul( sh ) ).toVar(), Ek = vec3( irr( vP.z ).mul( mix( 1., uK_l( iu( vP.xy ), 0. ).r, inn( vP.xy ) ) ) ).toVar();
	Ek.assign( mix( Ek, vec3( dot( Ek, vec3( .30, .40, .30 ) ) ), .62 ).mul( 1.05 ).add( sunT( vP.z ).mul( max( uKs.z, 0. ) ).mul( vec3( .055, .048, .040 ) ) ) );
	const n = vec3( normalize( vec3( g.negate(), 1. ) ) ).toVar();
	const nd = float( clamp( dot( n, d.negate() ), .03, 1. ) ).toVar();
	const F_ = float( add( .02, mul( .98, pow( sub( 1., nd ), 5. ) ) ) ).toVar();
	const mt = float( smoothstep( 8., 17., t.y ).mul( sub( 1., lk ) ) ).toVar();
	const K = vec3( mix( vec3( .31, .056, .032 ), vec3( .44, .18, .15 ), mt ) ).toVar();
	const cr = float( sqrt( sub( 1., sub( 1., d.z.mul( d.z ) ).div( 1.77 ) ) ) ).toVar();
	const Tw = vec3( exp( K.negate().mul( dep ).mul( add( 1., div( 1., cr ) ) ) ) ).toVar();
	const wc = vec3( mix( vec3( .0018, .0150, .0215 ), vec3( .036, .060, .048 ), mt ).mul( Es.mul( max( uKs.z, 0. ) ).mul( .8 ).add( Ek ) ) ).toVar();
	const bed = vec3( uSc_s( so ).rgb ).toVar();
	const c = vec3( bed.mul( Tw ).add( wc.mul( sub( 1., Tw ) ) ) ).toVar();
	const rr = vec3( reflect( d, n ) ).toVar();
	rr.z.assign( max( rr.z, .02 ) );
	rr.assign( normalize( rr ) );
	const rc = vec3( air( rr, 3e5, 7, 0. ).get( 'L' ) ).toVar();

	If( uCh.x.greaterThan( .01 ), () => {

		rc.assign( mix( rc, irr0( 4000. ).mul( .20 ).add( sunT( 4600. ).mul( .05 ) ), max( mul( .35, clamp( uCh.x, 0., 1. ) ), mul( .92, uOv ) ) ) );

	} );

	If( true, () => {

		const q = float( add( 1.5, fp.mul( 20. ) ) ).toVar(), hit = float( - 1. ).toVar();

		Loop( 11, () => {

			const e = vec3( vP.add( rr.mul( q ) ) ).toVar();

			If( e.z.lessThan( hgt( e.xy, clamp( log2( q.mul( .03 ) ), 0., 5. ) ) ), () => {

				hit.assign( q );
				Break();

			} );

			q.mulAssign( 1.75 );

		} );

		If( hit.greaterThan( 0. ), () => {

			const e = vec3( vP.add( rr.mul( hit ) ) ).toVar();
			const a4 = vec4( uOr_l( iu( e.xy ), clamp( log2( hit.mul( .006 ) ), 0., 5. ) ) ).toVar();
			rc.assign( a4.rgb.mul( a4.rgb ).div( PI ).mul( sunT( e.z ).mul( max( uKs.z.mul( .7 ).add( .1 ), 0. ) ).mul( sunSh( e.add( vec3( 0., 0., 14. ) ) ) ).add( irr( e.z ).mul( .75 ) ).add( vec3( .004, .006, .009 ) ) ) );

		} );

	} );

	const hv = vec3( normalize( uKs.sub( d ) ) ).toVar();
	const s2 = float( add( .004, mul( .05, tb ) ).add( fp.mul( .02 ) ) ).toVar();
	const hs = vec2( hv.xy.div( max( hv.z, .05 ) ).add( g ) ).toVar();
	const D = float( exp( dot( hs, hs ).negate().div( s2 ) ).div( PI.mul( s2 ).mul( pow( max( hv.z, .05 ), 4. ) ) ) ).toVar();
	const sp = vec3( Es.mul( min( D.mul( .02 ).div( mul( 4., max( nd, .15 ) ) ), 12. ) ).mul( smoothstep( 0., .03, uKs.z ) ).mul( sub( 1., uOv ) ) ).toVar();
	c.assign( mix( c, rc, F_ ).add( sp ) );

	/* piana: na bystrzach, za kamieniami, przy brzegu i pod wodospadem */

	const la = float( mix( uD_s( ua.div( vec2( 3.4, 1.5 ) ), 0. ).b.mul( .5 ).add( uD_s( ua.div( vec2( 1.05, .52 ) ), 4. ).b.mul( .5 ) ), uD_s( ub.div( vec2( 3.4, 1.5 ) ), 0. ).b.mul( .5 ).add( uD_s( ub.div( vec2( 1.05, .52 ) ), 4. ).b.mul( .5 ) ), wf ) ).toVar();
	const ki = float( 0. ).toVar();

	If( tb.greaterThan( .2 ).and( fp.lessThan( .3 ) ), () => {

		const q = vec2( vP.xy ).toVar();

		Loop( 3, ( { i } ) => {

			ki.assign( max( ki, kam( q.sub( dir.mul( .8 ).mul( float( i ) ) ), tb, t.y ).mul( sub( 1., mul( .12, float( i ) ) ) ) ) );

		} );

		ki.assign( smoothstep( t.w.mul( .55 ), t.w.mul( 1.15 ), ki ) );

	} );

	const bz = float( smoothstep( .16, .02, dep ).mul( add( .25, mul( .6, tb ) ) ).mul( sub( 1., lk ) ).mul( smoothstep( .02, .18, tb ) ) ).toVar();
	const fo = float( clamp( mul( 0.80, smoothstep( .30, 1., tb ) ).mul( add( .35, mul( .95, vn( vec2( a.y.mul( .33 ).sub( uTm.mul( .35 ) ), a.x.mul( .6 ) ) ) ) ) ).add( ki.mul( .8 ) ).add( bz ), 0., 1. ) ).toVar();
	const m = float( smoothstep( sub( 1.03, fo.mul( .95 ) ), sub( 1.25, fo.mul( .80 ) ), la.add( .07 ) ) ).toVar();
	m.assign( mix( m, fo.mul( fo ).mul( .7 ), smoothstep( .12, .8, fp ) ) );
	const wh = vec3( vec3( .82, .85, .86 ).mul( add( .74, mul( .36, la ) ) ).div( PI ).mul( Es.mul( add( .35, mul( .55, max( uKs.z, 0. ) ) ) ).add( Ek.mul( 1.05 ) ).add( vec3( .010, .013, .018 ) ) ) ).toVar();
	c.assign( mix( c, wh, m.mul( sub( 1., fa ) ) ) );

	/* spadajaca woda: biale smugi, coraz rzadsze ku dolowi */

	If( fa.greaterThan( 0. ), () => {

		const vf = float( sqrt( add( 1., mul( 19.6, l ).mul( .5 ) ) ) ).toVar();
		const T2 = float( .55 ).toVar();
		const j0 = float( fract( uTm.div( T2 ) ) ).toVar(), j1 = float( fract( uTm.div( T2 ).add( .5 ) ) ).toVar(), wj = float( abs( j0.mul( 2. ).sub( 1. ) ) ).toVar();
		const p0 = vec2( l.sub( vf.mul( T2 ).mul( j0.sub( .5 ) ) ), a.x ).toVar(), p1 = vec2( l.sub( vf.mul( T2 ).mul( j1.sub( .5 ) ) ).add( 11.3 ), a.x.add( 4.1 ) ).toVar();
		const s0 = float( mix( smg( p0, fp ), smg( p1, fp ), wj ) ).toVar();
		const kr = float( sub( 1., abs( a.x ).div( a.z ) ) ).toVar();
		const ge = float( smoothstep( 0., .25, kr.add( s0.sub( .5 ).mul( .5 ) ) ) ).toVar();
		const rz = float( smoothstep( .0, 70., l ) ).toVar();
		const al = float( smoothstep( add( .22, mul( .20, rz ) ), add( .50, mul( .14, rz ) ), s0.add( mul( .34, sub( 1., rz ) ).mul( smoothstep( 3., 0., l ) ) ).add( .10 ) ).mul( ge ) ).toVar();
		al.assign( max( al, mul( .55, ge ).mul( smoothstep( .9, .0, l ) ) ) );
		const fw = vec3( vec3( .80, .835, .85 ).mul( add( .55, mul( .75, s0 ) ) ).div( PI ).mul( Es.mul( add( .45, mul( .4, max( dot( normalize( vec3( dir, .25 ) ), uKs ), 0. ) ) ) ).add( Ek.mul( 1.05 ) ).add( vec3( .010, .013, .018 ) ) ) ).toVar();
		const gz = vec3( mix( bed.mul( .8 ).add( wc.mul( .25 ) ), rc, .14 ) ).toVar();
		c.assign( mix( c, mix( gz, fw, clamp( al.mul( 1.15 ), 0., 1. ) ), fa ) );
		const kry = float( clamp( al.mul( 1.6 ).add( mul( .25, sub( 1., rz ) ) ), 0., 1. ).mul( ge ) ).toVar();
		c.assign( mix( bed, c, mix( 1., kry, fa ) ) );

	} ).Else( () => {

		c.assign( mix( bed, c, smoothstep( 0., .05, dep ) ) );

	} );

	return vec4( c, vL );

}, { vP: 'vec3', vL: 'float', a: 'vec4', l: 'float', px: 'ivec2', sc: 'vec2', w: 'float', return: 'vec4' } );
